import crypto from "crypto";

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, v];
    }),
  );

  const timestamp = parts["t"];
  const sig = parts["v1"];
  if (!timestamp || !sig) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  if (sig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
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
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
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

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    return { configured: true, reason: "Stripe session creation failed." };
  }

  const json = (await res.json()) as { url?: string };
  return { configured: true, checkoutUrl: json.url };
}
