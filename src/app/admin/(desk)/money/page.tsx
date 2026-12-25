import type { Metadata } from "next";
import Link from "next/link";
import { moneySettingsAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Bars } from "@/components/admin/Bars";
import { Stats } from "@/components/admin/office";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { addMonths, gbp, monthRange, owedList, postRegular, profitAndLoss, VAT_THRESHOLD, yearTurnover } from "@/lib/control/money";
import { openBooks } from "@/lib/control/office";
import { addDays, today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Profit and VAT" };

const pounds = (p: number) => (p ? (p / 100).toFixed(2) : "");

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireStaff("money");
  const day = today();
  const asked = (await searchParams).month ?? "";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : day.slice(0, 7);
  await postRegular(day).catch(() => console.error("Regular costs not recorded"));
  const books = await openBooks();
  const m = books.money;
  const [from, to] = monthRange(month);
  const now = profitAndLoss(books, from, to);
  const history = Array.from({ length: 6 }, (_, i) => addMonths(from, i - 5).slice(0, 7)).map((k) => ({ k, ...profitAndLoss(books, ...monthRange(k)) }));
  const owed = owedList(books, day).reduce((n, o) => n + o.pence, 0);
  const turnover = yearTurnover(books, day);
  const quarter = profitAndLoss(books, addDays(addMonths(day, -3), 1), day);
  const taxYear = day.slice(5) >= "04-06" ? `${day.slice(0, 4)}-04-06` : `${Number(day.slice(0, 4)) - 1}-04-06`;
  return (
    <>
      <Title sub="Income counts on the day of the work, whether or not it's been paid yet. Costs count on the day on the receipt.">Profit and VAT</Title>
      <form className="mb-6 flex max-w-sm items-end gap-3"><Labelled id="month" label="Month"><input id="month" name="month" type="month" defaultValue={month} max={day.slice(0, 7)} className="field" /></Labelled><button className="btn btn-outline">Show</button></form>
      <Stats items={[
        { label: "Earned", value: gbp(now.inPence), note: m.monthTargetPence ? `${Math.round((now.inPence / m.monthTargetPence) * 100)}% of your ${gbp(m.monthTargetPence)} target` : `${now.visits} visits` },
        { label: "Spent", value: gbp(now.outPence), href: `/admin/costs?month=${month}` },
        { label: "Profit", value: gbp(now.profit), note: now.inPence > 0 ? `${Math.round((now.profit / now.inPence) * 100)}% of what you earned` : undefined },
        { label: "Owed to you now", value: gbp(owed), href: "/admin/invoices" },
      ]} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Month by month">
          <table className="w-full text-right">
            <thead><tr className="text-sm text-muted"><th scope="col" className="py-2 text-left font-light">Month</th><th scope="col" className="py-2 font-light">Earned</th><th scope="col" className="py-2 font-light">Spent</th><th scope="col" className="py-2 font-light">Profit</th></tr></thead>
            <tbody>{history.map((h) => <tr key={h.k} className="border-t border-line"><th scope="row" className="py-3 text-left font-light"><Link href={`/admin/money?month=${h.k}`} className="underline-offset-4 hover:underline">{niceDate(`${h.k}-01`, { month: "short", year: "numeric" })}</Link></th><td>{gbp(h.inPence)}</td><td>{gbp(h.outPence)}</td><td>{gbp(h.profit)}</td></tr>)}</tbody>
          </table>
        </Box>
        <Box title="Where the money went">{now.byCategory.length ? <Bars rows={now.byCategory.map(([label, value]) => ({ label, value, show: gbp(value) }))} /> : <Empty>No costs recorded for this month, so the profit above is too high. <Link href="/admin/costs" className="underline underline-offset-4">Add your costs</Link></Empty>}</Box>
        <Box title="VAT">
          {m.vat ? (
            <><p>In the last three months you charged {gbp(quarter.vatOut)} and can claim back {gbp(quarter.vatIn)}.</p><p className="font-display mt-3 text-2xl">{gbp(Math.abs(quarter.vatOut - quarter.vatIn))} {quarter.vatOut >= quarter.vatIn ? "to put aside" : "to come back"}</p><p className="mt-3 text-sm text-muted">A guide, using standard VAT at 20%. Your accountant will use your exact VAT quarter and scheme.</p></>
          ) : (
            <><p>You've turned over {gbp(turnover)} in the last 12 months. You have to register for VAT once it passes {gbp(VAT_THRESHOLD)}.</p><div role="img" aria-label={`${Math.min(100, Math.round((turnover / VAT_THRESHOLD) * 100))}% of the way to the VAT threshold`} className="mt-4 h-2.5 bg-panel"><span className="block h-full bg-livery" style={{ width: `${Math.min(100, (turnover / VAT_THRESHOLD) * 100)}%` }} /></div><p className="mt-3 text-sm text-muted">If you expect to pass it in the next 30 days alone, that counts too. Ask your accountant.</p></>
          )}
        </Box>
        <Box title="For your accountant">
          <p className="mb-4 text-muted">Every sale and cost in one spreadsheet.</p>
          <form action="/api/admin/books" className="grid gap-4 sm:grid-cols-2"><Labelled id="from" label="From"><input id="from" name="from" type="date" required defaultValue={taxYear} className="field" /></Labelled><Labelled id="to" label="To"><input id="to" name="to" type="date" required defaultValue={day} className="field" /></Labelled><div className="sm:col-span-2"><button className="btn btn-outline">Download</button></div></form>
        </Box>
        <Box title="Money settings" id="settings" className="xl:col-span-2">
          <ActionForm action={moneySettingsAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Labelled id="target" label="Monthly target (£)"><input id="target" name="target" inputMode="decimal" defaultValue={pounds(m.monthTargetPence)} className="field" /></Labelled>
            <Labelled id="vanDay" label="Cost of a day out in the van (£)" hint="Wages, fuel, finance and insurance for one day."><input id="vanDay" name="vanDay" inputMode="decimal" defaultValue={pounds(m.vanDayPence)} className="field" /></Labelled>
            <Labelled id="termsDays" label="Days to pay an invoice"><input id="termsDays" name="termsDays" type="number" min={0} max={90} required defaultValue={m.termsDays} className="field" /></Labelled>
            <Labelled id="payee" label="Bank account name"><input id="payee" name="payee" maxLength={80} defaultValue={m.payee} autoComplete="off" className="field" /></Labelled>
            <Labelled id="sortCode" label="Sort code"><input id="sortCode" name="sortCode" inputMode="numeric" defaultValue={m.sortCode} autoComplete="off" className="field" /></Labelled>
            <Labelled id="account" label="Account number" hint="Shown on invoices, so customers can pay by transfer."><input id="account" name="account" inputMode="numeric" defaultValue={m.account} autoComplete="off" className="field" /></Labelled>
            <label className="flex min-h-11 items-center gap-3 self-end"><input type="checkbox" name="vat" defaultChecked={m.vat} className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> We're registered for VAT</label>
            <Labelled id="vatNumber" label="VAT number"><input id="vatNumber" name="vatNumber" maxLength={20} defaultValue={m.vatNumber} className="field" /></Labelled>
            <Labelled id="vatFrom" label="Registered from"><input id="vatFrom" name="vatFrom" type="date" defaultValue={m.vatFrom} className="field" /></Labelled>
            <label className="col-span-full flex min-h-11 items-center gap-3"><input type="checkbox" name="morningEmail" defaultChecked={m.morningEmail} className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> Email me what needs doing each morning</label>
            <div className="col-span-full"><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
          <p className="mt-4 text-sm text-muted">Your business name and address come from <Link href="/admin/settings" className="underline underline-offset-4">Settings</Link>.</p>
        </Box>
      </div>
    </>
  );
}
