import type { Metadata } from "next";
import Link from "next/link";
import { Box, Empty, Title } from "@/components/admin/ui";
import { unreadForTeam, type ClientRecord } from "@/lib/control/clients";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  await requireStaff("enquiries");
  const talks = (await listRows<ClientRecord>("clients")).filter((c) => c.data.messages.length).sort((a, b) => b.data.messages.at(-1)!.at.localeCompare(a.data.messages.at(-1)!.at));
  return (
    <>
      <Title sub="From clients who are signed in. To write to someone first, open them in Customers.">Messages</Title>
      <Box>
        {talks.length === 0 && <Empty>No messages yet.</Empty>}
        <ul>
          {talks.map(({ id, data }) => {
            const last = data.messages.at(-1)!;
            const unread = unreadForTeam(data);
            return (
              <li key={id} className="border-t border-line first:border-0">
                <Link href={`/admin/messages/${id}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 transition-colors hover:bg-panel/60 sm:px-2">
                  <span className="min-w-0">{data.name}{data.company && ` (${data.company})`}{unread > 0 && <span className="rounded-card ml-2 bg-accent-fill px-2 py-0.5 text-sm text-on-fill">{unread} new</span>}<span className="block max-w-xl truncate text-muted">{last.from === "team" && `${last.who.split(" ")[0]}: `}{last.text}</span></span>
                  <span className="text-sm text-muted">{new Date(last.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Box>
    </>
  );
}
