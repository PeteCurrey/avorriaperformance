import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { assistantReply } from "@/lib/chat/assistant";
import { guideReply } from "@/lib/chat/guide";
import { redact } from "@/lib/chat/redact";
import { saveChat, takeAiTurn } from "@/lib/chat/log";
import { BIKE_LABEL, type ChatDraft, type ChatReply } from "@/lib/chat/types";
import { clientIp } from "@/lib/client-ip";
import { getAvailability, getSettings, today } from "@/lib/control/settings";
import { findNearbyDays } from "@/lib/control/street";
import { checkRateLimit } from "@/lib/rate-limit";
import type { BicycleType } from "@/types/domain";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({
  chatId: z.string().uuid(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(40)
    .refine((m) => m[m.length - 1].role === "user" && m[m.length - 1].text.length <= 600),
  draft: z.object({
    bikes: z
      .array(
        z.object({
          type: z.enum(Object.keys(BIKE_LABEL) as [BicycleType, ...BicycleType[]]).optional(),
          serviceSlug: z.string().max(60).optional(),
          extraIds: z.array(z.string().max(60)).max(20),
        }),
      )
      .min(1)
      .max(6),
    postcode: z.string().max(10).optional(),
    date: z.string().max(10).optional(),
    window: z.enum(["morning", "midday", "afternoon"]).optional(),
    note: z.string().max(400).optional(),
    offer: z.string().max(60).optional(),
    offered: z.boolean().optional(),
  }),
});

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (!checkRateLimit(`chat:${ip}`, 20, 60_000).allowed || !checkRateLimit(`chat-day:${ip}`, 200, 86_400_000).allowed) {
    return NextResponse.json({ error: "That's a lot of messages. Wait a minute, then carry on." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "We couldn't read that. Try a shorter message." }, { status: 400 });

  const settings = await getSettings();
  if (!settings.chat.on) return NextResponse.json({ error: "Chat is switched off. Use the contact page instead." }, { status: 404 });

  const messages = parsed.data.messages.map((m) => ({ ...m, text: redact(m.text) }));
  // The model needs the first turn to be the customer's.
  const fromCustomer = messages.slice(messages.findIndex((m) => m.role === "user"));
  // The newest postcode they've typed, so a day we're already nearby can be offered in this reply.
  const typed = messages.filter((m) => m.role === "user").flatMap((m) => m.text.match(/\b[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}\b/gi) ?? []).at(-1);
  const draft: ChatDraft = { ...parsed.data.draft, freeDays: (await findNearbyDays(typed ?? parsed.data.draft.postcode ?? "")).slice(0, 3).map((d) => d.date) };
  const availability = await getAvailability();
  const day = today();
  const useAi = isClaudeConfigured() && (await takeAiTurn(day, settings.chat.dailyLimit));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: unknown) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // The visitor closed the page. Finish anyway so the chat is saved.
        }
      };
      let reply: ChatReply;
      try {
        if (!useAi) throw null;
        reply = await assistantReply(fromCustomer, draft, { settings, availability, today: day, onText: (text) => send({ type: "text", text }) });
      } catch (error) {
        if (error) console.error("AI chat failed, using the guide", error instanceof Error ? error.message : "unknown");
        reply = guideReply(messages[messages.length - 1].text, draft, { availability, upsell: settings.chat.upsell, today: day, name: settings.chat.name });
      }
      send({ type: "done", reply });
      await saveChat(parsed.data.chatId, [...messages, { role: "assistant", text: reply.text }], reply);
      try {
        controller.close();
      } catch {
        // Already closed.
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
