import { amountDue, getJob, JobError, type Job } from "@/lib/control/jobs";
import { closeCheckout, closeInvoicesFor, closeReader, settleReaderPayment } from "@/lib/control/payments";
import { AlreadyExistsError, getRow, insertRow, updateRow } from "@/lib/control/store";
import { addReader, addReaderBase, createReaderPayment, getPayment, getReader, isStripeConfigured, removeReader, sendToReader, StripeError } from "@/lib/stripe";

/**
 * Card readers. We tell Stripe the price, Stripe puts it on the reader, and the customer taps.
 * As with every payment, it only counts once Stripe says so.
 */

export interface SavedReader {
  id: string;
  label: string;
}
interface Readers {
  base?: string;
  items: SavedReader[];
}

const saved = async () => (await getRow<Readers>("settings", "readers"))?.data ?? { items: [] };
export const listReaders = async (): Promise<SavedReader[]> => (isStripeConfigured() ? (await saved()).items : []);
export const hasReaderBase = async () => Boolean((await saved()).base);

async function change(work: (r: Readers) => Readers) {
  await insertRow<Readers>("settings", "readers", { items: [] }).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  await updateRow<Readers>("settings", "readers", work);
}

/** `code` is the few words the reader shows when it's asked for one. */
export async function connectReader(code: string, label: string, base?: { line1: string; city: string; postcode: string }) {
  if (!isStripeConfigured()) throw new JobError("Connect Stripe first. Settings shows how.");
  let location = (await saved()).base;
  try {
    if (!location) {
      if (!base) throw new JobError("Add the address your readers are based at.");
      location = (await addReaderBase({ name: "Avorria Performance", ...base })).id;
      const made = location;
      await change((r) => ({ ...r, base: made }));
    }
    const reader = await addReader({ code, label, location });
    await change((r) => ({ ...r, items: [...r.items.filter((x) => x.id !== reader.id), { id: reader.id, label }] }));
  } catch (error) {
    if (error instanceof StripeError) throw new JobError(error.code === "no_answer" ? "Stripe didn't answer. Try again in a minute." : "Stripe didn't accept that. Get a new code from the reader, and check the address.");
    throw error;
  }
}

export async function disconnectReader(id: string) {
  try {
    await removeReader(id);
  } catch (error) {
    // Already gone at Stripe's end, so all that's left is our note of it.
    if (!(error instanceof StripeError) || error.code !== "resource_missing") throw new JobError("Stripe didn't answer, so the reader is still connected. Try again.");
  }
  await change((r) => ({ ...r, items: r.items.filter((x) => x.id !== id) }));
}

/** Puts what's owed on a visit onto a reader. */
export async function startReader(reference: string, readerId: string): Promise<void> {
  const reader = (await listReaders()).find((r) => r.id === readerId);
  if (!reader) throw new JobError("Pick a card reader.");
  let job = await getJob(reference);
  if (!job) throw new JobError("We can't find that visit.");
  if (amountDue(job) <= 0) throw new JobError("There's nothing to pay on this visit.");
  // Every other way to pay is shut first, so nobody pays twice.
  await closeCheckout(job);
  await closeInvoicesFor(reference);
  job = (await getJob(reference))!;
  const pence = amountDue(job);
  if (pence <= 0) throw new JobError("There's nothing to pay on this visit.");
  let intent = "";
  try {
    const now = await getReader(readerId);
    if (now.status === "offline") throw new JobError(`${reader.label} is off or has no signal. Wake it up and try again.`);
    if (now.action?.status === "in_progress") throw new JobError(`${reader.label} is busy with another payment.`);
    intent = (
      await createReaderPayment({
        pence,
        email: job.customer.email,
        description: `Bike workshop visit ${reference}`,
        metadata: { kind: "reader", reference },
        // Two quick taps make one payment, not two.
        idempotencyKey: `reader-${reference}-${pence}-${job.reader?.intent ?? "first"}`,
      })
    ).id;
    // Written down before the reader lights up, so we can always find it again.
    await updateRow<Job>("jobs", reference, (j) => {
      if (j.paid) throw new JobError("This visit has just been paid.");
      return { ...j, reader: { intent, reader: readerId, pence, at: new Date().toISOString() } };
    });
    await sendToReader(readerId, intent);
  } catch (error) {
    if (!(error instanceof StripeError)) throw error;
    // No answer means it may have worked, so leave it to be checked.
    if (intent && error.code === "no_answer") return;
    const after = await getJob(reference);
    if (after) await closeReader(after);
    throw new JobError(`We couldn't reach ${reader.label}. Check it's on and has signal, then try again.`);
  }
}

export type ReaderState = { state: "waiting" | "paid" | "stopped" } | { state: "failed"; why: string };

/** How a payment on a reader is getting on. Records it as soon as it's gone through. */
export async function checkReader(reference: string): Promise<ReaderState> {
  const job = await getJob(reference);
  if (!job) throw new JobError("We can't find that visit.");
  if (job.paid) return { state: "paid" };
  if (!job.reader?.pence) return { state: "stopped" };
  const { intent, reader } = job.reader;
  try {
    const payment = await getPayment(intent);
    if (await settleReaderPayment(payment)) return { state: "paid" };
    if (payment.status === "canceled") return { state: "stopped" };
    if (payment.status === "processing") return { state: "waiting" };
    const { action } = await getReader(reader);
    if (action?.process_payment_intent?.payment_intent !== intent) return { state: "stopped" };
    if (action.status === "failed") return { state: "failed", why: action.failure_message ?? "The card wasn't accepted." };
  } catch (error) {
    // A patchy signal. Keep looking.
    if (!(error instanceof StripeError)) throw error;
  }
  return { state: "waiting" };
}

/** Takes the price off the reader. If the card went through first, it's recorded instead. */
export async function stopReader(reference: string): Promise<ReaderState> {
  const job = await getJob(reference);
  if (!job) throw new JobError("We can't find that visit.");
  try {
    await closeReader(job);
  } catch (error) {
    const now = await checkReader(reference);
    if (now.state !== "paid") throw error;
    return now;
  }
  return { state: "stopped" };
}
