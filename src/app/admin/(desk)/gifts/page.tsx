import type { Metadata } from "next";
import Link from "next/link";
import { issueGiftAction, stopGiftAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { formatGBP } from "@/data/services";
import { giftPath, isUsable, type Gift } from "@/lib/control/gifts";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Gift cards" };

const SHORT = { day: "numeric", month: "short", year: "numeric" } as const;
const state = (g: Gift) => (g.status === "stopped" ? "Stopped" : g.status === "refunded" ? "Refunded" : g.balance <= 0 ? "Used up" : isUsable(g) ? "Ready to use" : "Run out");

export default async function GiftsPage() {
  await requireStaff("jobs_all");
  const rows = await listRows<Gift>("gifts").catch(() => null);
  const cards = (rows ?? []).filter((r) => r.data.status !== "pending");
  const live = cards.filter((r) => isUsable(r.data));
  return (
    <>
      <Title sub="Cards bought on the website, and any you make here. The code is the money, so only read it out to whoever owns the card.">Gift cards</Title>
      {!rows && <p role="alert" className="mb-6 border-l-4 border-red-600 pl-3">We can't read gift cards yet. Settings shows which script to run.</p>}
      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[["Sold", formatGBP(cards.filter((r) => r.data.status !== "refunded" && r.data.paid?.method !== "Free").reduce((n, r) => n + r.data.pence, 0))], ["Still to be used", formatGBP(live.reduce((n, r) => n + r.data.balance, 0))], ["Cards ready to use", String(live.length)]].map(([k, v]) => <div key={k} className="rounded-card border border-line bg-raised p-5"><dt className="text-muted">{k}</dt><dd className="font-display mt-1 text-3xl">{v}</dd></div>)}
      </dl>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Box title="Every card">
          {cards.length ? (
            <ul>
              {cards.map(({ id, data: g }) => (
                <li key={id} className="flex flex-wrap items-start justify-between gap-4 border-t border-line py-4 first:border-0 first:pt-0">
                  <div>
                    <p>{formatGBP(g.pence)}, ending {g.code?.slice(-4)} <span className="text-muted">({state(g)})</span></p>
                    <p className="text-sm text-muted">{g.buyer.name}, {g.buyer.email}. {g.issuedBy ? `Made by ${g.issuedBy}, ${g.paid?.method.toLowerCase()}` : "Bought online"} {niceDate(g.paidAt ?? g.at, SHORT)}. Use by {niceDate(g.until ?? "", SHORT)}.</p>
                    {g.balance !== g.pence && g.status !== "refunded" && <p className="text-sm">{formatGBP(g.balance)} left</p>}
                    {g.uses.map((u) => <p key={u.ref} className="text-sm"><Link href={`/admin/jobs/${u.ref}`} className="underline underline-offset-4">{u.ref}</Link>: {formatGBP(u.pence)}</p>)}
                    <Link href={giftPath(id)} target="_blank" className="text-sm underline underline-offset-4">Open the card</Link>
                  </div>
                  {g.status === "active" && g.balance > 0 && <ActionForm action={stopGiftAction.bind(null, id)} confirm="Stop this card being used?"><SubmitButton kind="outline" name="to" value="off">Stop it</SubmitButton></ActionForm>}
                  {g.status === "stopped" && <ActionForm action={stopGiftAction.bind(null, id)}><SubmitButton kind="outline" name="to" value="on">Turn back on</SubmitButton></ActionForm>}
                </li>
              ))}
            </ul>
          ) : <Empty>None yet.</Empty>}
        </Box>
        <Box title="Make one by hand" className="self-start">
          <p className="mb-4 text-muted">For someone who's paid you another way, or as a prize. Take the money first.</p>
          <ActionForm action={issueGiftAction} reset className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Labelled id="price" label="Amount (£)"><input id="price" name="price" required inputMode="decimal" className="field" /></Labelled>
              <Labelled id="method" label="Paid by"><select id="method" name="method" className="field"><option>Card</option><option>Cash</option><option>Bank transfer</option><option>Free</option></select></Labelled>
              <Labelled id="to" label="To"><input id="to" name="to" maxLength={60} className="field" /></Labelled>
              <Labelled id="from" label="From"><input id="from" name="from" maxLength={60} className="field" /></Labelled>
            </div>
            <Labelled id="message" label="Message"><textarea id="message" name="message" rows={2} maxLength={300} className="field" /></Labelled>
            <Labelled id="name" label="Buyer's name"><input id="name" name="name" required className="field" /></Labelled>
            <Labelled id="email" label="Buyer's email" hint="We send the card here."><input id="email" name="email" type="email" required className="field" /></Labelled>
            <div><SubmitButton>Make the card</SubmitButton></div>
          </ActionForm>
        </Box>
      </div>
    </>
  );
}
