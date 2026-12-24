import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Steps, WRAP } from "@/components/content/Blocks";
import { PageHero } from "@/components/layout/PageHero";
import { CALL_OUT_PENCE, formatGBP } from "@/data/services";
import { streetByCode } from "@/lib/control/street";
import { niceDate } from "@/lib/dates";

type Props = { params: Promise<{ code: string }> };

export const dynamic = "force-dynamic";

const find = (code: string) => streetByCode(code).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const day = await find((await params).code);
  return {
    title: day?.open ? `The bike workshop is near you on ${niceDate(day.date)}` : "Street Day",
    description: "Book the same day as your neighbour and there's no call-out charge.",
    robots: { index: false, follow: false },
  };
}

export default async function StreetPage({ params }: Props) {
  const day = await find((await params).code);
  if (!day) notFound();
  if (!day.open) {
    return (
      <PageHero photo="vanDriveway" size="full" title="That day has closed" intro="It's full, it's been moved or it's been and gone. You can still have the van to yourself on another day.">
        <Link href="/book" className="btn btn-primary">Pick another day</Link>
      </PageHero>
    );
  }
  return (
    <>
      <PageHero
        photo="vanDriveway"
        size="full"
        title={<>We're near you on {niceDate(day.date)}</>}
        intro={`The van is already booked in ${day.sector}, ${day.areaName}. Have your bike done the same day and you won't pay a call-out or travel charge.`}
        aside={
          <form action="/book" className="rounded-card bg-raised p-6 sm:p-8">
            <input type="hidden" name="day" value={day.date} />
            <label htmlFor="street-postcode" className="mono-label">Your postcode</label>
            <input id="street-postcode" name="postcode" required placeholder={`${day.sector}…`} autoComplete="postal-code" maxLength={8} className="field mt-2" />
            <button className="btn btn-primary mt-4 w-full">See your price</button>
            <p className="mt-4 text-muted">The offer is for postcodes starting {day.sector}. Nothing to pay now.</p>
          </form>
        }
      />
      <section className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
        <div>
          <h2 className="font-display text-3xl sm:text-4xl">One trip, more bikes</h2>
          <p className="mt-4 max-w-lg text-lg text-muted">
            A visit under £100 of labour normally has a {formatGBP(CALL_OUT_PENCE)} call-out, because we have to get to you. That day we're already there, so you don't pay it.
          </p>
          <Link href="/services" className="mt-6 inline-block underline underline-offset-4">Services and prices</Link>
        </div>
        <Steps
          items={[
            { title: "Book the same day", body: "Tell us the bike and what it needs. The price updates as you go." },
            { title: "We confirm a time", body: "We'll fit you in before or after the visit we already have." },
            { title: "Hand over the bike", body: "We work on it in the van outside, and ask before fitting any parts." },
          ]}
        />
      </section>
    </>
  );
}
