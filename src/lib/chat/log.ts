import { AlreadyExistsError, deleteOlderThan, insertRow, updateRow } from "@/lib/control/store";
import { redact } from "@/lib/chat/redact";
import type { ChatMessage, ChatReply } from "@/lib/chat/types";
import { checkRateLimit } from "@/lib/rate-limit";

export const CHAT_KEEP_DAYS = 90;

export interface ChatRecord {
  messages: ChatMessage[];
  source: ChatReply["source"];
  postcode?: string;
  /** How far it got. */
  reached: "talking" | "booking form" | "message form";
  updatedAt: string;
}

/** Keeps a copy for staff with contact details taken out. A fault here never stops the chat. */
export async function saveChat(id: string, messages: ChatMessage[], reply: ChatReply) {
  const reached = reply.card?.kind === "booking" ? "booking form" : reply.card?.kind === "message" ? "message form" : "talking";
  const record: ChatRecord = {
    messages: messages.map((m) => ({ role: m.role, text: redact(m.text) })),
    source: reply.source,
    postcode: reply.draft.postcode,
    reached,
    updatedAt: new Date().toISOString(),
  };
  try {
    const found = await updateRow<ChatRecord>("chats", id, (old) => ({ ...record, reached: reached === "talking" ? old.reached : reached }));
    if (found) return;
    await insertRow("chats", id, record);
    await deleteOlderThan("chats", new Date(Date.now() - CHAT_KEEP_DAYS * 86_400_000).toISOString());
  } catch (error) {
    if (!(error instanceof AlreadyExistsError)) console.error("Chat not saved");
  }
}

/** Counts AI replies across the whole site each day, so a busy day can't run up a surprise bill. */
export async function takeAiTurn(day: string, limit: number): Promise<boolean> {
  const id = `ai-turns-${day}`;
  try {
    let allowed = true;
    const found = await updateRow<{ count: number }>("settings", id, (v) => {
      allowed = v.count < limit;
      return allowed ? { count: v.count + 1 } : v;
    });
    if (!found) await insertRow("settings", id, { count: 1 });
    return allowed;
  } catch {
    return checkRateLimit(id, limit, 86_400_000).allowed;
  }
}
