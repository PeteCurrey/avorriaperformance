import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { takeAiTurn } from "@/lib/chat/log";
import { today } from "@/lib/control/settings";
import { currentStaff, homeFor } from "@/lib/control/staff";
import { builtInReply } from "@/lib/office/built-in";
import { morganReply } from "@/lib/office/morgan";
import type { OfficeReply } from "@/lib/office/types";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Shared by the whole office each day, so a busy day can't run up a surprise bill. */
const DAILY = 300;

const schema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(8000) })).min(1).max(40).refine((m) => m[m.length - 1].role === "user"),
});

export async function POST(request: NextRequest) {
  const staff = await currentStaff();
  if (!staff || homeFor(staff) !== "/admin") return NextResponse.json({ error: "Sign in again to carry on." }, { status: 401 });
  // JSON only, so another site can't post here with the staff member's cookie.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "We couldn't read that." }, { status: 415 });
  if (!checkRateLimit(`ask:${staff.id}`, 20, 60_000).allowed) return NextResponse.json({ error: "That's a lot at once. Wait a minute, then carry on." }, { status: 429 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "We couldn't read that. Try a shorter message." }, { status: 400 });
  const messages = parsed.data.messages.slice(parsed.data.messages.findIndex((m) => m.role === "user"));
  const useAi = isClaudeConfigured() && (await takeAiTurn(`office-${today()}`, DAILY));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // They closed the page.
        }
      };
      let reply: OfficeReply | undefined;
      if (useAi) {
        try {
          reply = await morganReply(messages, { staff, onText: (text) => send({ type: "text", text }), onStep: (step) => send({ type: "step", step }) });
        } catch (error) {
          console.error("Morgan failed, using the built-in answers", error instanceof Error ? error.message : "unknown");
        }
      }
      try {
        reply ??= await builtInReply(messages[messages.length - 1].text, staff);
        send({ type: "done", reply });
      } catch {
        send({ type: "error", error: "The database didn't answer. Try again in a moment." });
      }
      try {
        controller.close();
      } catch {
        // Already closed.
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
