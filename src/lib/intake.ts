import { promises as fs } from "fs";
import path from "path";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { isDemoMode } from "@/lib/runtime-mode";

export type IntakeKind = "booking" | "enquiry" | "care_interest";

export class IntakeUnavailableError extends Error {}

const LOCAL_FILE = path.join(process.cwd(), "data", "runtime", "intake.json");

/**
 * Every customer request goes through here. It either reaches durable storage or throws:
 * callers must never tell a customer their request was received when it was not saved.
 */
export async function saveIntake(kind: IntakeKind, reference: string, payload: unknown) {
  if (isDemoMode()) {
    await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
    let rows: unknown[] = [];
    try {
      rows = JSON.parse(await fs.readFile(LOCAL_FILE, "utf8"));
    } catch {
      // First local request: start a new file.
    }
    rows.push({ kind, reference, payload, createdAt: new Date().toISOString() });
    await fs.writeFile(LOCAL_FILE, JSON.stringify(rows, null, 2), "utf8");
    return;
  }

  if (!isSupabaseAdminConfigured()) {
    throw new IntakeUnavailableError("Supabase is not configured.");
  }
  const { error } = await createSupabaseAdminClient()
    .from("intake_requests")
    .insert({ kind, reference, payload });
  if (error) {
    console.error("Intake save failed", { kind, code: error.code });
    throw new IntakeUnavailableError(error.message);
  }
}
