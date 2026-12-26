import crypto from "crypto";
import { isHosted } from "@/lib/runtime-mode";

/** The version this file was written against. Pinned, so a change at Stripe's end can't alter what we send. */
const API_VERSION = "2025-06-30.basil";
/** Stripe's own libraries refuse anything older, so a copied webhook can't be replayed later. */
const TOLERANCE_SECONDS = 300;
const TIMEOUT_MS = 10_000;

export function isStripeConfigured(): boolean {
  // Without the site's address, Stripe would send people who have paid to the wrong place.
  if (isHosted() && !process.env.NEXT_PUBLIC_SITE_URL) return false;
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null, now = Date.now()): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const parts = signatureHeader.split(",").map((kv) => kv.split("=") as [string, string]);
  const timestamp = parts.find(([k]) => k === "t")?.[1];
  if (!timestamp) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex"));
  // There are several v1 entries while a secret is being changed over. Any one of them will do.
  const signed = parts.some(([k, v]) => k === "v1" && v?.length === expected.length && crypto.timingSafeEqual(Buffer.from(v), expected));
  return signed && Math.abs(now / 1000 - Number(timestamp)) <= TOLERANCE_SECONDS;
}

export class StripeError extends Error {}

async function stripe<T>(path: string, { form, idempotencyKey }: { form?: URLSearchParams; idempotencyKey?: string } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`https://api.stripe.com/v1/${path}`, {
      method: form ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Stripe-Version": API_VERSION,
        ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: form?.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new StripeError("Stripe didn't answer.");
  }
  if (!res.ok) {
    const code = ((await res.json().catch(() => null)) as { error?: { code?: string; type?: string } } | null)?.error;
    console.error("Stripe refused a request", { path: path.split("/").slice(0, 2).join("/"), status: res.status, code: code?.code ?? code?.type });
    throw new StripeError("Stripe refused the request.");
  }
  return res.json() as Promise<T>;
}

export interface CheckoutSession {
  id: string;
  url: string | null;
  status: "open" | "complete" | "expired" | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number | null;
  currency: string | null;
  payment_intent: string | null;
  metadata: Record<string, string> | null;
}

/** One card payment on Stripe's own page. Card details never touch this site. */
export function createCardCheckout(p: { email: string; name: string; pence: number; successUrl: string; cancelUrl: string; metadata: Record<string, string>; idempotencyKey: string }) {
  const form = new URLSearchParams({
    mode: "payment",
    // Cards, Apple Pay and Google Pay. No instalments.
    "payment_method_types[0]": "card",
    customer_email: p.email,
    success_url: p.successUrl,
    cancel_url: p.cancelUrl,
    "line_items[0][price_data][currency]": "gbp",
    "line_items[0][price_data][product_data][name]": p.name,
    "line_items[0][price_data][unit_amount]": String(p.pence),
    "line_items[0][quantity]": "1",
  });
  for (const [k, v] of Object.entries(p.metadata)) form.set(`metadata[${k}]`, v);
  return stripe<CheckoutSession>("checkout/sessions", { form, idempotencyKey: p.idempotencyKey });
}

export const getCheckout = (id: string) => stripe<CheckoutSession>(`checkout/sessions/${encodeURIComponent(id)}`);

/** Closes an unpaid checkout so it can't be paid later. Throws if it has already been paid. */
export async function expireCheckout(id: string) {
  const session = await getCheckout(id);
  if (session.status === "expired") return;
  if (session.status === "complete") throw new StripeError("Already paid.");
  await stripe(`checkout/sessions/${encodeURIComponent(id)}/expire`, { form: new URLSearchParams() });
}

export async function createStripeCheckoutSession(params: {
  customerEmail: string;
  productName: string;
  unitAmountPence: number;
  mode: "payment" | "subscription";
  interval?: "month" | "year";
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}): Promise<{ configured: boolean; checkoutUrl?: string; reason?: string }> {
  if (!process.env.STRIPE_SECRET_KEY) {
    return {
      configured: false,
      reason:
        "Stripe billing is not yet configured in this environment. Paid memberships and service plan entitlements cannot be activated without verified payment.",
    };
  }

  const body = new URLSearchParams();
  body.set("mode", params.mode);
  body.set("customer_email", params.customerEmail);
  body.set("success_url", params.successUrl);
  body.set("cancel_url", params.cancelUrl);
  body.set("line_items[0][price_data][currency]", "gbp");
  body.set("line_items[0][price_data][product_data][name]", params.productName);
  body.set("line_items[0][price_data][unit_amount]", String(params.unitAmountPence));
  body.set("line_items[0][quantity]", "1");
  if (params.mode === "subscription" && params.interval) {
    body.set("line_items[0][price_data][recurring][interval]", params.interval);
  }
  for (const [k, v] of Object.entries(params.metadata)) {
    body.set(`metadata[${k}]`, v);
  }
  try {
    const session = await stripe<CheckoutSession>("checkout/sessions", { form: body });
    return { configured: true, checkoutUrl: session.url ?? undefined };
  } catch {
    return { configured: true, reason: "Stripe session creation failed." };
  }
}
