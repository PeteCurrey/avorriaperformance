import type { Metadata } from "next";
import { Bars } from "@/components/admin/Bars";
import { Stats } from "@/components/admin/office";
import { Box, Empty, Title } from "@/components/admin/ui";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { isUsable, type Gift } from "@/lib/control/gifts";
import { listRows } from "@/lib/control/store";
import { getMoney, pulse } from "@/lib/control/money";
import { amountDue, giftPence, jobTotal, listJobs } from "@/lib/control/jobs";
import { today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Figures" };

function months(count: number) {
  const [y, m] = today().split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(y, m - 1 - (count - 1 - i), 1)).toISOString().slice(0, 7));
}

export default async function ReportsPage() {
  await requireStaff("reports");
  const [jobs, gifts, money] = await Promise.all([listJobs(), listRows<Gift>("gifts").catch(() => []), getMoney()]);
  const week = pulse(jobs);
  const over = week.takePerDay - money.vanDayPence;
  const online = jobs.reduce((n, j) => n + (j.paid?.method === "Card online" || j.paid?.method === "Card reader" ? j.paid.pence - (j.paid.refundedPence ?? 0) : 0), 0);
  const done = jobs.filter((j) => j.status === "done");
  const total = done.reduce((s, j) => s + jobTotal(j), 0);
  const byService = new Map<string, number>();
  for (const b of jobs.filter((j) => j.status !== "cancelled").flatMap((j) => j.bikes)) byService.set(b.serviceSlug, (byService.get(b.serviceSlug) ?? 0) + 1);
  const sources = (["website", "chat", "phone", "fleet", "reminder"] as const).map((s) => ({ s, n: jobs.filter((j) => j.source === s).length }));

  return (
    <>
      <Title sub="Finished visits, by the day of the visit. Prices include approved parts.">Figures</Title>
      <h2 className="font-display mb-3 text-xl">The four to watch, over the last 28 days</h2>
      <Stats items={[
        { label: "Taken per day out", value: week.vanDays ? formatGBP(week.takePerDay) : "None yet", note: week.vanDays && money.vanDayPence ? `${formatGBP(Math.abs(over))} ${over < 0 ? "short of" : "over"} what a day costs` : `${week.vanDays} days out` },
        { label: "Hours booked per day out", value: week.vanDays ? week.hoursPerDay.toFixed(1) : "None yet" },
        { label: "Workplace days booked", value: week.businessDays, note: "In the next 28 days" },
        { label: "Customers who came back", value: week.customers ? `${week.returning}%` : "None yet", note: `Of ${week.customers} in the last year` },
      ]} />
      <h2 className="font-display mb-3 text-xl">Since you started</h2>
      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[["Earned so far", formatGBP(total)], ["Visits done", done.length], ["Average visit", done.length ? formatGBP(Math.round(total / done.length)) : "None yet"], ["Still to be paid", formatGBP(jobs.reduce((s, j) => s + amountDue(j), 0))], ["Paid through Stripe", formatGBP(online)], ["Paid with gift cards", formatGBP(jobs.reduce((s, j) => s + giftPence(j), 0))], ["Gift cards still to be used", formatGBP(gifts.filter((g) => isUsable(g.data)).reduce((s, g) => s + g.data.balance, 0))]].map(([k, v]) => (
          <div key={k} className="rounded-card border border-line bg-raised p-5"><dt className="text-muted">{k}</dt><dd className="font-display mt-1 text-3xl">{v}</dd></div>
        ))}
      </dl>
      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Last six months">
          <Bars rows={months(6).map((m) => { const v = done.filter((j) => j.date.startsWith(m)).reduce((s, j) => s + jobTotal(j), 0); return { label: new Date(`${m}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long" }), value: v, show: formatGBP(v) }; })} />
        </Box>
        <Box title="Where bookings come from"><Bars rows={sources.map(({ s, n }) => ({ label: { website: "Website form", chat: "Chat", phone: "Phone", fleet: "Fleet dashboard", reminder: "Service offer" }[s], value: n, show: String(n) }))} /></Box>
        <Box title="Most booked">{byService.size ? <Bars rows={[...byService].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([slug, n]) => ({ label: getServiceBySlug(slug)?.name ?? slug, value: n, show: String(n) }))} /> : <Empty>No bookings yet.</Empty>}</Box>
      </div>
    </>
  );
}
