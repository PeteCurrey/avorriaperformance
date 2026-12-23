import type { Metadata } from "next";
import { Box, Empty, Title } from "@/components/admin/ui";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  await requireStaff("team");
  const rows = await listRows<{ who: string; what: string; at: string }>("audit", 300);
  return (
    <>
      <Title sub="Changes to the team, settings, website and enquiries. Each visit keeps its own history.">Activity</Title>
      <Box>
        {rows.length === 0 && <Empty>Nothing yet.</Empty>}
        <ul>{rows.map((r) => <li key={r.id} className="grid gap-x-6 border-t border-line py-3 first:border-0 sm:grid-cols-[11rem_1fr]"><time dateTime={r.data.at} className="text-muted">{new Date(r.data.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })}</time><span>{r.data.who}: {r.data.what}</span></li>)}</ul>
      </Box>
    </>
  );
}
