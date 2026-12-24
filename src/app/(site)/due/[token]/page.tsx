import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { answerOfferAction } from "@/app/(site)/due/[token]/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { PageHero } from "@/components/layout/PageHero";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { CANCEL_SHORT } from "@/data/terms";
import { getOffer, isLive, offerTotal } from "@/lib/control/offers";
import { remindersOff } from "@/lib/control/reminders";
import { niceDate } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your bike is due", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function DuePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const offer = await getOffer(token).catch(() => null);
  if (!offer) notFound();
  const service = getServiceBySlug(offer.serviceSlug)!;
  const another = `/book?service=${service.slug}&postcode=${encodeURIComponent(offer.postcode)}`;
  const off = await remindersOff(offer.customer.email).catch(() => false);
  const stop = off ? <p className="text-muted">Service reminders are off.</p> : (
    <ActionForm action={answerOfferAction.bind(null, token)}><button type="submit" name="answer" value="stop" className="min-h-11 text-muted underline underline-offset-4 hover:text-ink">Stop all service reminders</button></ActionForm>
  );

  if (!isLive(offer)) {
    return (
      <>
        <PageHero photo="chain" size="half" title={offer.status === "taken" ? "That's booked" : "This offer has closed"} intro={offer.status === "taken" ? "Check your email for the visit. You can also see it in your account." : "The bike still needs seeing to. Pick any day and we'll come to you."}>
          <Link href={offer.status === "taken" ? "/account" : another} className="btn btn-primary">{offer.status === "taken" ? "Open your account" : "Pick a day"}</Link>
        </PageHero>
        <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8 lg:px-12">{stop}</div>
      </>
    );
  }
  return (
    <>
      <PageHero
        photo="chain"
        size="full"
        title={<>We're nearby on {niceDate(offer.date)} at {offer.time}</>}
        intro={`Your ${offer.bike.name} is due ${/^[AEIOU]/.test(service.name) ? "an" : "a"} ${service.name}. Shall we do it while we're there?`}
        aside={
          <div className="rounded-card bg-raised p-6 sm:p-8">
            <dl className="space-y-2">
              {([[service.name, offer.labourPence], ["Call-out", offer.callOutPence], ["Travel", offer.travelFeePence]] as const).map(([k, v]) => v > 0 && <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd>{formatGBP(v)}</dd></div>)}
              {offer.joined && <div className="flex justify-between gap-4"><dt className="text-muted">Call-out and travel</dt><dd>None that day</dd></div>}
              <div className="flex justify-between gap-4 border-t border-line pt-3 text-xl"><dt>Total before parts</dt><dd>{formatGBP(offerTotal(offer))}</dd></div>
            </dl>
            {offer.why && <p className="mt-4 text-muted">What we noted last time: {offer.why}</p>}
            <p className="mt-4 text-muted">Same place as before, {offer.postcode}.</p>
            <ActionForm action={answerOfferAction.bind(null, token)} className="mt-6 grid gap-3">
              <p className="text-sm text-muted">By booking, you agree to our <Link href="/terms" target="_blank" className="underline">booking terms</Link> and ask us to do the work on that day, even though it's inside your 14 days to cancel. If you cancel partway, you pay for what's done. {CANCEL_SHORT} Parts are extra, and only with your yes.</p>
              <SubmitButton name="answer" value="yes">Yes, book it and pay {formatGBP(offerTotal(offer))} for the visit</SubmitButton>
              <Link href={another} className="btn btn-outline">Pick another day</Link>
              <button type="submit" name="answer" value="later" className="min-h-11 text-muted underline underline-offset-4 hover:text-ink">Not now</button>
            </ActionForm>
            <p className="mt-2 text-sm text-muted">Nothing to pay now. We're holding this time until the end of {niceDate(offer.until)}.</p>
          </div>
        }
      />
      <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8 lg:px-12">{stop}</div>
    </>
  );
}
