import { isClaudeConfigured } from "@/lib/ai/claude";
import { listIntake } from "@/lib/intake";
import { isDemoMode } from "@/lib/runtime-mode";
import { getRow, listRows } from "@/lib/control/store";

export interface Check {
  name: string;
  ok: boolean;
  fix: string;
}

const works = (run: () => Promise<unknown>) => run().then(() => true, () => false);

/** Migration 0014 leaves a note in the settings when it has run. */
const accountsReady = async () => isDemoMode() || ((await getRow<{ version: number }>("settings", "schema").catch(() => null))?.data.version ?? 0) >= 14;

/** What still needs setting up before everything works. Never shows a value, only whether it's there. */
export async function siteChecks(): Promise<Check[]> {
  const [intake, control, accounts] = await Promise.all([works(() => listIntake("booking", 1)), works(() => listRows("jobs", 1)), accountsReady()]);
  const env = (name: string) => Boolean(process.env[name]);
  return [
    { name: "Bookings can be saved", ok: intake, fix: "Run supabase/migrations/0012_intake_requests.sql in the Supabase SQL editor." },
    { name: "Jobs, staff and settings can be saved", ok: control, fix: "Run supabase/migrations/0013_control_room.sql in the Supabase SQL editor." },
    { name: "Client accounts, photos and stock can be saved", ok: accounts, fix: "Run supabase/migrations/0014_accounts_and_field.sql in the Supabase SQL editor." },
    { name: "Logins are secured", ok: isDemoMode() || env("AVORRIA_AUTH_SECRET"), fix: "Add AVORRIA_AUTH_SECRET in Vercel. Make one with: openssl rand -hex 32" },
    { name: "Emails can be sent", ok: env("RESEND_API_KEY") && env("EMAIL_FROM"), fix: "Add RESEND_API_KEY and EMAIL_FROM in Vercel." },
    { name: "Booking alerts have an inbox", ok: env("BOOKINGS_ALERT_EMAIL"), fix: "Add BOOKINGS_ALERT_EMAIL in Vercel." },
    { name: "AI answers are on", ok: isClaudeConfigured(), fix: "Add ANTHROPIC_API_KEY in Vercel. Until then the chat and the desk use built-in answers." },
  ];
}
