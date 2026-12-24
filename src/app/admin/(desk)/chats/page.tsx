import type { Metadata } from "next";
import { Box, Empty, Title } from "@/components/admin/ui";
import { CHAT_KEEP_DAYS, type ChatRecord } from "@/lib/chat/log";
import { getSettings } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";

export const metadata: Metadata = { title: "Chats" };

export default async function ChatsPage() {
  await requireStaff("enquiries");
  const [chats, { chat }] = await Promise.all([listRows<ChatRecord>("chats", 200), getSettings()]);
  const forms = chats.filter((c) => c.data.reached === "booking form").length;
  return (
    <>
      <Title sub={`What people asked ${chat.name}, the AI assistant. Contact details are taken out, and chats are deleted after ${CHAT_KEEP_DAYS} days.`}>Chats</Title>
      <Box title={chats.length ? `${chats.length} recent, ${forms} reached the booking form` : undefined}>
        {chats.length === 0 && <Empty>No chats yet.</Empty>}
        {chats.map((c) => {
          const first = c.data.messages.find((m) => m.role === "user")?.text ?? "";
          return (
            <details key={c.id} className="border-t border-line">
              <summary className="flex cursor-pointer flex-wrap justify-between gap-x-6 gap-y-1 py-4 hover:bg-panel/60 sm:px-2">
                <span className="min-w-0 max-w-xl truncate">{first}</span>
                <span className="text-sm text-muted">{new Date(c.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}, {c.data.reached === "talking" ? "just talking" : `reached the ${c.data.reached}`}, {c.data.source === "ai" ? "AI" : "built-in answers"}</span>
              </summary>
              <ol className="max-w-2xl space-y-3 pb-6 sm:px-2">
                {c.data.messages.map((m, i) => <li key={i} className={`whitespace-pre-line border-l-2 pl-3 ${m.role === "user" ? "border-livery" : "border-line text-muted"}`}><span className="block text-sm">{m.role === "user" ? "Customer" : chat.name}</span>{m.text}</li>)}
              </ol>
            </details>
          );
        })}
      </Box>
    </>
  );
}
