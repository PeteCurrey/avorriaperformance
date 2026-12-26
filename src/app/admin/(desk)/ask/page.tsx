import type { Metadata } from "next";
import { AskMorgan } from "@/components/admin/AskMorgan";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Ask Morgan" };

export default async function AskPage() {
  const staff = await requireStaff();
  return (
    <>
      <AskMorgan who={staff.id} />
      {!isClaudeConfigured() && <p className="max-w-3xl border-l-4 border-livery pl-3 text-muted">AI isn't switched on yet, so Morgan is giving built-in answers from your records. Add ANTHROPIC_API_KEY in Cloudflare for full conversations, drafts and advice.</p>}
    </>
  );
}
