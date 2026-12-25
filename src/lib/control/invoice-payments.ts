import crypto from "crypto";
import { getJob, JobError, type Job } from "@/lib/control/jobs";
import { byRef, gbp, invoicePath, invoiceState, type Invoice } from "@/lib/control/money";
import { getInvoice, settleVisitsOn } from "@/lib/control/office";
import { canPayOnline, closeCheckout, closeInvoiceCheckout, demoUrl, pretend, returnUrl, REUSE_MS } from "@/lib/control/payments";
import { today } from "@/lib/control/settings";
import { updateRow } from "@/lib/control/store";
import { notifyInvoicePaid, notifyInvoiceProblem } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { createCardCheckout, getCheckout, isStripeConfigured, StripeError, type CheckoutSession } from "@/lib/stripe";

/** Invoices paid online. The invoice and its number stay ours. Stripe only takes the money. */

const visitsOn = async (i: Invoice) => (await Promise.all(i.jobs.map(getJob))).filter((j): j is Job => Boolean(j));

/** Where to send someone to pay what's left on an invoice. */
export async function invoiceCheckout(id: string): Promise<string> {
  if (!canPayOnline()) throw new JobError("We can't take online payments yet. Please pay by bank transfer, or reply to our email.");
  const invoice = await getInvoice(id);
  if (invoice?.status !== "sent") throw new JobError("There's nothing to pay on this invoice.");
  const jobs = await visitsOn(invoice);
  const { left: pence } = invoiceState(id, invoice, byRef(jobs));
  if (pence <= 0) throw new JobError("There's nothing left to pay on this invoice.");
  if (pretend()) return demoUrl("invoice", id);
  const open = invoice.checkout;
  if (open?.pence === pence && Date.now() - Date.parse(open.at) < REUSE_MS) return open.url;
  await closeInvoiceCheckout(id, invoice);
  // Each visit has a payment page of its own.
  for (const job of jobs) await closeCheckout(job);
  const ask = (bank: boolean) =>
    createCardCheckout({
      email: invoice.customer.email,
      name: `Invoice ${invoice.number}`,
      pence,
      bank,
      successUrl: returnUrl("invoice", id),
      cancelUrl: `${SITE_URL}${invoicePath(id)}`,
      metadata: { kind: "invoice", invoice: id },
      idempotencyKey: `invoice-${id}-${pence}-${open?.id ?? "first"}${bank ? "" : "-card"}`,
    });
  let session: CheckoutSession;
  try {
    // Paying by bank has to be switched on in Stripe. If it isn't, cards still work.
    session = await ask(true).catch((error) => {
      if (error instanceof StripeError && error.code !== "no_answer") return ask(false);
      throw error;
    });
  } catch {
    throw new JobError("We couldn't open the payment page. Try again in a minute.");
  }
  if (!session.url) throw new JobError("We couldn't open the payment page. Try again in a minute.");
  await updateRow<Invoice>("invoices", id, (i) => ({ ...i, checkout: { id: session.id, url: session.url!, pence, at: new Date().toISOString() } }));
  return session.url;
}

/** Records an online payment. Money we weren't expecting is kept apart and flagged, never lost or hidden. */
export async function settleInvoice(id: string, payment: { ref: string; pence: number; intent?: string }) {
  const before = await getInvoice(id);
  // Failing makes Stripe try again, and shows it as a problem there.
  if (!before) throw new Error("Payment for an unknown invoice");
  const jobs = await visitsOn(before);
  let outcome = "again" as "again" | "paid" | "extra";
  const saved = (await updateRow<Invoice>("invoices", id, (i) => {
    if (i.payments.some((p) => p.ref === payment.ref) || i.extra?.some((x) => x.ref === payment.ref)) {
      outcome = "again";
      return i;
    }
    const at = new Date().toISOString();
    const { left } = invoiceState(id, i, byRef(jobs));
    if (payment.pence > left) {
      outcome = "extra";
      return { ...i, checkout: undefined, extra: [...(i.extra ?? []), { ...payment, at }], history: [{ at, who: "Online payment", what: `${gbp(payment.pence)} came in when ${gbp(left)} was owed. Refund it in Stripe` }, ...i.history] };
    }
    outcome = "paid";
    return { ...i, checkout: undefined, payments: [...i.payments, { id: crypto.randomUUID(), date: today(), pence: payment.pence, method: "Online", who: "Stripe", ref: payment.ref, intent: payment.intent }], history: [{ at, who: "Online payment", what: `Paid ${gbp(payment.pence)}` }, ...i.history] };
  }))!;
  // Even when it's a repeat, in case the first try stopped halfway.
  await settleVisitsOn(id, saved, jobs, "Online payment");
  if (outcome === "paid") await notifyInvoicePaid(saved, id, payment.pence);
  if (outcome === "extra") await notifyInvoiceProblem(saved, id, payment.pence);
  return saved;
}

/** Acts on a finished checkout from Stripe. False if it isn't for an invoice, or hasn't been paid. */
export async function settleInvoiceCheckout(s: CheckoutSession): Promise<boolean> {
  if (s.metadata?.kind !== "invoice" || s.payment_status !== "paid") return false;
  if (s.currency !== "gbp" || !s.amount_total) throw new Error("Unexpected payment currency or amount");
  await settleInvoice(s.metadata.invoice, { ref: s.id, pence: s.amount_total, intent: s.payment_intent ?? undefined });
  return true;
}

/** Someone has come back from the payment page. Asks Stripe directly, so they needn't wait for its message. */
export async function checkInvoiceReturned(invoice: Invoice) {
  if (invoice.checkout && isStripeConfigured()) await settleInvoiceCheckout(await getCheckout(invoice.checkout.id));
}

/** A refund made in Stripe. `total` is everything refunded so far. False if it wasn't for an invoice. */
export async function recordInvoiceRefund(id: string, intent: string, total: number): Promise<boolean> {
  if (!(await getInvoice(id))) return false;
  await updateRow<Invoice>("invoices", id, (i) => {
    const known = (i.refunds ?? []).filter((r) => r.intent === intent).reduce((n, r) => n + r.pence, 0);
    // Giving back money that was never owed doesn't change what we earned.
    if (!i.payments.some((p) => p.intent === intent) || total <= known) return i;
    const at = new Date().toISOString();
    return { ...i, refunds: [...(i.refunds ?? []), { intent, pence: total - known, at }], history: [{ at, who: "Online payment", what: `Refunded ${gbp(total - known)} in Stripe. Ask your accountant about a credit note` }, ...i.history] };
  });
  return true;
}
