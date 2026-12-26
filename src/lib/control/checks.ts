import { isClaudeConfigured } from "@/lib/ai/claude";
import { isStripeConfigured } from "@/lib/stripe";
import { listIntake } from "@/lib/intake";
import { isDemoMode } from "@/lib/runtime-mode";
import { getRow, listRows } from "@/lib/control/store";

export interface Check {
  name: string;
  ok: boolean;
  fix: string;
}

const works = (run: () => Promise<unknown>) => run().then(() => true, () => false);

/** From migration 0014 on, each one leaves its number in the settings when it has run. */
const schemaVersion = async () => (isDemoMode() ? Infinity : ((await getRow<{ version: number }>("settings", "schema").catch(() => null))?.data.version ?? 0));

/** What still needs setting up before everything works. Never shows a value, only whether it's there. */
export async function siteChecks(): Promise<Check[]> {
  const [intake, control, schema] = await Promise.all([works(() => listIntake("booking", 1)), works(() => listRows("jobs", 1)), schemaVersion()]);
  const env = (name: string) => Boolean(process.env[name]);
  return [
    { name: "Bookings can be saved", ok: intake, fix: "Run supabase/migrations/0012_intake_requests.sql in the Supabase SQL editor." },
    { name: "Jobs, staff and settings can be saved", ok: control, fix: "Run supabase/migrations/0013_control_room.sql in the Supabase SQL editor." },
    { name: "Client accounts, photos and stock can be saved", ok: schema >= 14, fix: "Run supabase/migrations/0014_accounts_and_field.sql in the Supabase SQL editor." },
    { name: "Fleet tags and service offers can be saved", ok: schema >= 15, fix: "Run supabase/migrations/0015_fleet_tags_and_offers.sql in the Supabase SQL editor, after 0014." },
    { name: "Gift cards and exact times can be saved", ok: schema >= 16, fix: "Run supabase/migrations/0016_gift_cards_and_times.sql in the Supabase SQL editor, after 0015." },
    { name: "Invoices, costs, sales and tasks can be saved", ok: schema >= 17, fix: "Run supabase/migrations/0017_business_management.sql in the Supabase SQL editor, after 0016." },
    { name: "The site knows its own address", ok: isDemoMode() || env("NEXT_PUBLIC_SITE_URL"), fix: "Add NEXT_PUBLIC_SITE_URL in Cloudflare, such as https://www.example.com. Emails and card payments need it to bring people back to the site." },
    { name: "Logins are secured", ok: isDemoMode() || env("AVORRIA_AUTH_SECRET"), fix: "Add AVORRIA_AUTH_SECRET in Cloudflare. Make one with: openssl rand -hex 32" },
    { name: "Emails can be sent", ok: env("RESEND_API_KEY") && env("EMAIL_FROM"), fix: "Add RESEND_API_KEY and EMAIL_FROM in Cloudflare." },
    { name: "Booking alerts have an inbox", ok: env("BOOKINGS_ALERT_EMAIL"), fix: "Add BOOKINGS_ALERT_EMAIL in Cloudflare." },
    { name: "Service offers can send themselves", ok: env("CRON_SECRET"), fix: "Optional. Add CRON_SECRET in Cloudflare (make one with: openssl rand -hex 32), then switch it on in Settings." },
    { name: "Card payments are on", ok: isStripeConfigured(), fix: "In Stripe, add a webhook to your site address followed by /api/stripe/webhook, for checkout.session.completed, checkout.session.async_payment_succeeded, payment_intent.succeeded and charge.refunded. Then add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in Cloudflare. Until then, take payment in person." },
    { name: "AI answers are on", ok: isClaudeConfigured(), fix: "Add ANTHROPIC_API_KEY in Cloudflare. Until then the chat, the desk and Morgan use built-in answers." },
  ];
}
