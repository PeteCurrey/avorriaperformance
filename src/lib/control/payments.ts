import { formatGBP } from "@/data/services";
import { activateGift, getGift, giftPath, newGiftId, returnToGift, takeFromGift, type Gift } from "@/lib/control/gifts";
import { amountDue, editJob, giftPence, JobError, visitPath, type Job } from "@/lib/control/jobs";
import { deleteRow, insertRow, listRowsBy, updateRow } from "@/lib/control/store";
import { notifyGift, notifyPaid, notifyPaymentProblem } from "@/lib/notify";
import { isDemoMode } from "@/lib/runtime-mode";
import { SITE_URL } from "@/lib/site";
import { createCardCheckout, expireCheckout, getCheckout, isStripeConfigured, StripeError, type CheckoutSession } from "@/lib/stripe";

/**
 * Money in: card payments for visits and gift cards. Stripe takes the card. We only ever believe a payment
 * after asking Stripe or getting a signed message from it, and recording one twice changes nothing.
 */

/** Local demo builds have a stand-in for the card page. Hosted sites can never reach it. */
const pretend = () => isDemoMode() && !isStripeConfigured();
export const canPayOnline = () => isStripeConfigured() || pretend();

/** Stripe closes a payment page after 24 hours, so stop reusing it a little before. */
const REUSE_MS = 23 * 3_600_000;

const demoUrl = (kind: string, id: string) => `/api/pay/demo?kind=${kind}&id=${encodeURIComponent(id)}`;
const returnUrl = (kind: string, id: string) => `${SITE_URL}/api/pay/return?kind=${kind}&id=${encodeURIComponent(id)}`;
const linkOf = (job: Job) => visitPath(job).replace("/visit/", "");

/** Closes any payment page still open for a visit, before the amount changes or it's paid another way. */
export async function closeCheckout(job: Job) {
  if (!job.checkout || !isStripeConfigured()) return;
  try {
    await expireCheckout(job.checkout.id);
    // Remembered without a price, so it's never offered again and the next one gets a new key.
    const { id } = job.checkout;
    await updateRow<Job>("jobs", job.reference, (j) => (j.checkout?.id === id ? { ...j, checkout: { ...j.checkout, pence: 0 } } : j));
  } catch (error) {
    if (!(error instanceof StripeError)) throw error;
    throw new JobError("There's a card payment for this visit already open or going through. Refresh the page in a minute and check.");
  }
}

/** Where to send someone to pay what's owed on a visit. */
export async function visitCheckout(job: Job): Promise<string> {
  if (!canPayOnline()) throw new JobError("We can't take card payments here yet. Please pay your technician, or send us a message.");
  const pence = amountDue(job);
  if (pence <= 0) throw new JobError("There's nothing to pay on this visit.");
  if (pretend()) return demoUrl("visit", linkOf(job));
  if (job.checkout?.pence === pence && Date.now() - Date.parse(job.checkout.at) < REUSE_MS) return job.checkout.url;
  await closeCheckout(job);
  let session: CheckoutSession;
  try {
    session = await createCardCheckout({
      email: job.customer.email,
      name: job.status === "cancelled" ? `Late cancellation, visit ${job.reference}` : `Bike workshop visit ${job.reference}`,
      pence,
      successUrl: returnUrl("visit", linkOf(job)),
      cancelUrl: `${SITE_URL}${visitPath(job)}`,
      metadata: { kind: "visit", reference: job.reference },
      // Two quick taps get the same payment page, not two.
      idempotencyKey: `visit-${job.reference}-${pence}-${job.checkout?.id ?? "first"}`,
    });
  } catch {
    throw new JobError("We couldn't open the payment page. Try again in a minute.");
  }
  if (!session.url) throw new JobError("We couldn't open the payment page. Try again in a minute.");
  await updateRow<Job>("jobs", job.reference, (j) => ({ ...j, checkout: { id: session.id, url: session.url!, pence, at: new Date().toISOString() } }));
  return session.url;
}

export async function giftCheckout(g: Pick<Gift, "pence" | "to" | "from" | "message" | "buyer">): Promise<string> {
  if (!canPayOnline()) throw new JobError("Gift cards aren't on sale online yet. Send us a message and we'll sort one out.");
  const id = newGiftId();
  await insertRow<Gift>("gifts", id, { ...g, status: "pending", balance: 0, at: new Date().toISOString(), uses: [] });
  if (pretend()) return demoUrl("gift", id);
  try {
    const session = await createCardCheckout({
      email: g.buyer.email,
      name: `Avorria gift card, ${formatGBP(g.pence)}`,
      pence: g.pence,
      successUrl: returnUrl("gift", id),
      cancelUrl: `${SITE_URL}/gift-cards`,
      metadata: { kind: "gift", gift: id },
      idempotencyKey: `gift-${id}`,
    });
    if (!session.url) throw new StripeError("No payment page");
    await updateRow<Gift>("gifts", id, (x) => ({ ...x, checkout: { id: session.id, url: session.url!, pence: g.pence, at: new Date().toISOString() } }));
    return session.url;
  } catch (error) {
    await deleteRow("gifts", id).catch(() => {});
    if (error instanceof StripeError) throw new JobError("We couldn't open the payment page. Try again in a minute.");
    throw error;
  }
}

/** Records a payment on a visit. A second payment is kept and flagged, never lost or hidden. */
export async function settleVisit(reference: string, payment: { ref: string; pence: number; intent?: string }) {
  let outcome = "again" as "paid" | "again" | "extra";
  let short = 0;
  const change = (job: Job): Job => {
    if (job.paid?.ref === payment.ref || job.extra?.some((x) => x.ref === payment.ref)) {
      outcome = "again";
      return job;
    }
    const at = new Date().toISOString();
    if (job.paid) {
      outcome = "extra";
      return { ...job, checkout: undefined, extra: [...(job.extra ?? []), { ...payment, at }], history: [...job.history, { at, who: "Card payment", what: `Second payment of ${formatGBP(payment.pence)} came in. Refund it in Stripe` }] };
    }
    outcome = "paid";
    short = amountDue(job) - payment.pence;
    return { ...job, checkout: undefined, paid: { method: "Card online", pence: payment.pence, at, ref: payment.ref, intent: payment.intent }, history: [...job.history, { at, who: "Card payment", what: `Paid ${formatGBP(payment.pence)} online${short ? `, but ${formatGBP(short + payment.pence)} was due` : ""}` }] };
  };
  const job = await updateRow<Job>("jobs", reference, change);
  // Money has arrived for a visit we don't have. Failing makes Stripe try again and shows it as a problem there.
  if (!job) throw new Error("Payment for an unknown visit");
  if (outcome === "paid") await notifyPaid(job, payment.pence);
  if (outcome === "extra" || (outcome === "paid" && short !== 0)) await notifyPaymentProblem(job, payment.pence);
  return job;
}

export async function settleGift(id: string, payment: { ref: string; pence: number; intent?: string }) {
  const gift = await getGift(id);
  if (!gift) throw new Error("Payment for an unknown gift card");
  if (gift.pence !== payment.pence) throw new Error("Gift card payment doesn't match its value");
  const done = await activateGift(id, { method: "Card online", ref: payment.ref, intent: payment.intent });
  if (done?.first) await notifyGift(done.gift, giftPath(id));
}

/** Acts on a finished checkout from Stripe. False if it isn't one of ours, or hasn't been paid. */
export async function settleCheckout(s: CheckoutSession): Promise<boolean> {
  const { kind, reference, gift } = s.metadata ?? {};
  if ((kind !== "visit" && kind !== "gift") || s.payment_status !== "paid") return false;
  if (s.currency !== "gbp" || !s.amount_total) throw new Error("Unexpected payment currency or amount");
  const payment = { ref: s.id, pence: s.amount_total, intent: s.payment_intent ?? undefined };
  if (kind === "visit") await settleVisit(reference, payment);
  else await settleGift(gift, payment);
  return true;
}

/** Someone has come back from the card page. Asks Stripe directly, so they needn't wait for its message. */
export async function checkReturned(checkout: { id: string } | undefined) {
  if (checkout && isStripeConfigured()) await settleCheckout(await getCheckout(checkout.id));
}

/** A refund made in Stripe. Finds what it was for and records it here. */
export async function recordRefund(intent: string, refundedPence: number, full: boolean): Promise<boolean> {
  const at = new Date().toISOString();
  for (const { id } of await listRowsBy<Job>("jobs", ["paid", "intent"], intent)) {
    await updateRow<Job>("jobs", id, (j) => (j.paid?.intent !== intent || j.paid.refundedPence === refundedPence ? j : { ...j, paid: { ...j.paid, refundedPence }, history: [...j.history, { at, who: "Card payment", what: `Refunded ${formatGBP(refundedPence)} in total` }] }));
    return true;
  }
  for (const { id } of await listRowsBy<Gift>("gifts", ["paid", "intent"], intent)) {
    await updateRow<Gift>("gifts", id, (g) => ({ ...g, refundedPence, ...(full ? { status: "refunded" as const, balance: 0 } : {}) }));
    return true;
  }
  return false;
}

/** Puts a gift card towards a finished visit. Returns what's still to pay. */
export async function useGift(job: Job, code: string): Promise<{ job: Job; pence: number; left: number }> {
  if (job.status !== "done") throw new JobError("You can use a gift card once the work is done.");
  if (amountDue(job) <= 0) throw new JobError("There's nothing to pay on this visit.");
  // Or they could pay the full price on a page opened earlier, as well as using the card.
  await closeCheckout(job);
  const taken = await takeFromGift(code, job.reference, amountDue(job));
  try {
    const saved = await editJob(job.reference, "Customer", `Used ${formatGBP(taken.pence)} from a gift card`, (j) => {
      const due = amountDue(j);
      if (due < taken.pence) throw new JobError("The amount to pay has just changed. Refresh the page and try again.");
      const at = new Date().toISOString();
      const next = { ...j, credit: [...(j.credit ?? []), { gift: taken.id, pence: taken.pence, at }] };
      return due === taken.pence ? { ...next, paid: { method: "Gift card", pence: 0, at } } : next;
    });
    if (!saved) throw new JobError("We can't find that visit.");
    if (saved.paid) await notifyPaid(saved, giftPence(saved));
    return { job: saved, pence: taken.pence, left: amountDue(saved) };
  } catch (error) {
    await returnToGift(taken.id, job.reference);
    throw error;
  }
}
