import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { answerQuoteAction } from "@/app/quote/[id]/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Labelled } from "@/components/admin/Labelled";
import { PrintButton } from "@/components/dash/PrintButton";
import { longDate, Paper } from "@/components/Paper";
import { gbp, getMoney, quoteOpen, totals } from "@/lib/control/money";
import { getQuote } from "@/lib/control/office";
import { getSettings } from "@/lib/control/settings";

export const metadata: Metadata = { title: "Quote", robots: { index: false, follow: false }, referrer: "same-origin" };
export const dynamic = "force-dynamic";

/** Private to whoever holds the link. */
export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await getQuote(id).catch(() => null);
  if (!q) notFound();
  if (q.status === "draft" || q.status === "withdrawn") {
    return (
      <main className="mx-auto w-full max-w-4xl px-5 py-16">
        <h1 className="font-display text-4xl">{q.status === "draft" ? "We're changing this quote" : "This quote has been withdrawn"}</h1>
        <p className="mt-4 text-lg text-muted">{q.status === "draft" ? "We'll email you when the new one's ready." : "Reply to our email if you'd like a fresh one."}</p>
      </main>
    );
  }
  const [money, { business }] = await Promise.all([getMoney(), getSettings()]);
  const open = quoteOpen(q);
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-8 print:max-w-none print:p-0">
      <div className="mb-6 print:hidden"><PrintButton /></div>
      <Paper kind="Quote" number={q.number} facts={[["Good until", longDate(q.until)]]} from={{ ...business, vatNumber: q.vat === "none" ? "" : money.vatNumber }} doc={q}>
        {q.status === "accepted" && <p className="mt-6 border-l-4 border-livery pl-3 text-xl">Accepted by {q.answeredBy}. Thank you. We'll be in touch to arrange the day.</p>}
        {q.status === "declined" && <p className="mt-6 border-l-4 border-livery pl-3 text-xl">You turned this one down. Thanks for letting us know.</p>}
        {q.status === "sent" && !open && <p className="mt-6 border-l-4 border-livery pl-3 text-xl">This quote ran out on {longDate(q.until)}. Reply to our email if you'd like a fresh one.</p>}
      </Paper>
      {open && (
        <div className="mt-6 grid gap-6 print:hidden md:grid-cols-[1.6fr_1fr]">
          <section className="rounded-card border border-line border-l-4 border-l-livery bg-raised p-6">
            <h2 className="font-display text-2xl">Happy to go ahead?</h2>
            <p className="mt-2 text-muted">You're accepting this quote for {gbp(totals(q).total)} and our <Link href="/terms" className="underline underline-offset-4">booking terms</Link>. There's nothing to pay now.</p>
            <ActionForm action={answerQuoteAction.bind(null, id)} className="mt-5 grid gap-4">
              <Labelled id="name" label="Your full name"><input id="name" name="name" required maxLength={120} autoComplete="name" className="field" /></Labelled>
              <div><SubmitButton name="answer" value="yes">Accept the quote</SubmitButton></div>
            </ActionForm>
          </section>
          <section className="rounded-card border border-line bg-raised p-6">
            <h2 className="font-display text-2xl">Not for you?</h2>
            <p className="mt-2 text-muted">Reply to our email if you'd like something changed. Or turn it down here.</p>
            <ActionForm action={answerQuoteAction.bind(null, id)} confirm="Turn this quote down?" className="mt-5"><SubmitButton kind="outline" name="answer" value="no">No, thank you</SubmitButton></ActionForm>
          </section>
        </div>
      )}
    </main>
  );
}
