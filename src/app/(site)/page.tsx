import { publishedReviews } from "@/lib/control/content";
import Image from "next/image";
import { ServiceCard } from "@/components/services/ServiceCard";
import { PHOTOS, type PhotoId } from "@/data/photos";
import Link from "next/link";
import { PostcodeCheck } from "@/components/booking/PostcodeCheck";
import { CarePlans } from "@/components/care/CarePlans";
import { WorkshopDesk } from "@/components/desk/WorkshopDesk";
import { SampleRecord } from "@/components/passport/SampleRecord";
import { JsonLd } from "@/components/seo/JsonLd";
import { SHELVES } from "@/data/van-shop";
import { SERVICE_AREAS } from "@/data/areas";
import { CALL_OUT_NOTE, formatGBP, getServiceBySlug } from "@/data/services";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { SITE_URL } from "@/lib/site";

const MENU = [
  { slug: "essential-check", note: "Safety check before an event, or after a winter in the shed" },
  { slug: "essential-service", note: "Gears, brakes and bearings adjusted, chain lubed" },
  { slug: "standard-service", note: "Everything above, plus a full degrease and both wheels trued" },
  { slug: "complete-service", note: "Bearings cleaned and regreased, drivetrain cleaned off the bike" },
  { slug: "performance-overhaul", note: "Stripped, rebuilt and set up for racing or big miles" },
  { slug: "suspension", note: "Fork and shock set-up, with oil and seal servicing available" },
];

const WORK: Array<{ slug: string; photo: PhotoId }> = [
  { slug: "brake-bleeding", photo: "brakes" },
  { slug: "drivetrain", photo: "chain" },
  { slug: "wheel-and-bearing", photo: "wheel" },
  { slug: "suspension", photo: "fork" },
  { slug: "bike-setup", photo: "stem" },
  { slug: "e-bike", photo: "ebike" },
];

const VISIT = [
  { title: "You pick a time", body: "See the labour price and the real gaps in our diary. Not home? Tell us which shed or reception the bike's in." },
  { title: "We park and set up", body: "The van carries its own stand, bench and lighting. We work in it or right beside it." },
  { title: "You approve any parts", body: "If something's worn, we show you the reading and the price. Nothing is fitted without a yes." },
  { title: "You get the record", body: "Readings, parts and what's due next go on the bike's Passport before we leave." },
];

export default async function HomePage() {
  const reviews = await publishedReviews();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: "Avorria Performance",
          description: "Mobile bicycle workshop servicing bikes at homes and workplaces.",
          url: SITE_URL,
          image: `${SITE_URL}/images/share.jpg`,
          areaServed: SERVICE_AREAS.map((a) => ({ "@type": "City", name: a.name })),
          priceRange: "££",
        }}
      />

      {/* Pulled up 69px so the photo runs behind the transparent header. */}
      <section className="theme-dark relative -mt-[69px] flex min-h-svh flex-col justify-end overflow-hidden bg-panel">
        {/* On phones the photo fills the top part only, so the headline sits below the van. */}
        <div className="hero-photo absolute inset-x-0 top-0 h-[60%] lg:h-full">
          <Image
            src="/images/van-hero-dusk.jpg"
            alt="The Avorria Performance van on the driveway of a large stone house at dusk, awning out and rear doors open, with a mechanic working on a mountain bike in the lit workshop"
            fill
            priority
            sizes="(max-aspect-ratio: 16/9) 178vh, 100vw"
            className="hero-frame object-cover"
          />
          <div aria-hidden="true" className="absolute inset-x-0 -bottom-1 h-1/3 bg-gradient-to-t from-panel to-transparent lg:hidden" />
          <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-2/5 bg-gradient-to-r from-panel/30 to-transparent lg:block" />
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-60 bg-gradient-to-b from-black/65 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 hidden h-[48%] bg-gradient-to-t from-panel via-panel/70 to-transparent lg:block" />
        <div className="relative mx-auto grid w-full max-w-[1360px] gap-6 px-5 pb-8 pt-[42svh] sm:px-8 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16 lg:px-12 lg:pb-12">
          <h1 className="hero-line font-display text-[2.25rem] sm:text-6xl lg:text-5xl xl:text-[3.9rem]">
            A full bike workshop, parked on your drive.
          </h1>
          <div className="hero-line" style={{ animationDelay: "200ms" }}>
            <p className="mb-5 max-w-md text-lg">
              We service road, mountain, gravel and e-bikes at your home or work. Labour from{" "}
              {formatGBP(getServiceBySlug("essential-check")!.pricePence)}, plus a call-out on smaller visits. You see the total before you book.
            </p>
            <PostcodeCheck />
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.35fr] lg:gap-16 lg:px-12 lg:py-24">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">What it costs</h2>
            <p className="mt-3 max-w-sm text-muted">
              Labour prices are fixed. Parts are quoted on the day and only fitted if you agree.
            </p>
            <div className="rounded-card relative mt-8 hidden aspect-[4/3] overflow-hidden lg:block">
              <Image
                src="/images/service-safety-check.jpg"
                alt="A mechanic using a torque wrench on a front axle inside the van"
                fill
                sizes="40vw"
                className="object-cover"
              />
            </div>
          </div>
          <div>
            <ul className="border-t border-ink">
              {MENU.map(({ slug, note }) => {
                const s = getServiceBySlug(slug)!;
                return (
                  <li key={slug} className="border-b border-line">
                    <Link href={s.routePath} className="group grid grid-cols-[1fr_auto] gap-x-6 py-5">
                      <span className="font-display text-xl group-hover:underline sm:text-2xl">{s.name}</span>
                      <span className="font-display text-right font-mono text-xl sm:text-2xl">{formatGBP(s.pricePence)}</span>
                      <span className="text-muted">{note}</span>
                      <span className="text-right text-sm text-muted">{s.estimatedDurationMinutes} min</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-muted">Labour prices. {CALL_OUT_NOTE}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/book" className="btn btn-primary">Book a visit</Link>
              <Link href="/services" className="btn btn-outline">See every service</Link>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <h2 className="font-display text-3xl sm:text-4xl">Single jobs and specialist work</h2>
          <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {WORK.map(({ slug, photo }) => (
              <li key={slug}>
                <ServiceCard slug={slug} photo={photo} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="border-t border-line bg-raised">
          <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
            <h2 className="font-display text-3xl sm:text-4xl">From people we've visited</h2>
            <ul className="mt-8 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((r) => (
                <li key={r.id} className="border-t border-ink pt-5">
                  <blockquote className="whitespace-pre-line text-lg">"{r.data.quote}"</blockquote>
                  <p className="mt-3 text-muted">{r.data.name}, {r.data.area}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section id="desk" className="theme-dark scroll-mt-16 bg-panel">
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl">Not sure what's wrong? Ask the desk.</h2>
            <p className="mt-3 text-lg text-muted">
              Describe it in your own words. You'll get a first read straight away, and your
              technician arrives already briefed.
            </p>
          </div>
          <WorkshopDesk aiEnabled={isClaudeConfigured()} />
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
            <div className="rounded-card relative aspect-[3/2] overflow-hidden lg:aspect-auto lg:min-h-[520px]">
              <Image
                src="/images/van-driveway.jpg"
                alt="A mechanic working on a mountain bike in a stand beside the van, on a customer's driveway"
                fill
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover"
              />
            </div>
            <div>
              <h2 className="font-display text-3xl sm:text-4xl">How a visit goes</h2>
              <ol className="mt-6">
                {VISIT.map((step) => (
                  <li key={step.title} className="border-t border-line py-5">
                    <h3 className="text-xl">{step.title}</h3>
                    <p className="mt-1 text-muted">{step.body}</p>
                  </li>
                ))}
              </ol>
              <Link href="/mobile-workshop" className="underline underline-offset-4">
                Look inside the workshop
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:items-center lg:gap-16 lg:px-12 lg:py-24">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Share the van with your street</h2>
            <p className="mt-4 max-w-lg text-lg">When a neighbour has their bike done the same day, neither of you pays a call-out.</p>
            <p className="mt-4 max-w-lg text-muted">Book your visit, and once it's confirmed you'll get a link to share. It shows the day and your part of the postcode, never your address.</p>
            <Link href="/street-days" className="btn btn-outline mt-7">How Street Days work</Link>
          </div>
          <div className="rounded-card relative aspect-[3/2] overflow-hidden">
            <Image src={PHOTOS.riders.src} alt={PHOTOS.riders.alt} fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-panel">
        <div className="mx-auto grid max-w-[1360px] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-24">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Your bike gets a service history, like a car</h2>
            <p className="mt-4 max-w-lg text-lg">
              Every visit is written to the bike's Passport: what we measured, what we fitted and
              what's due next.
            </p>
            <p className="mt-4 max-w-lg text-muted">
              When something's due, we can offer you a day we're already nearby at a set price. Say yes
              and it's booked.
            </p>
            <Link href="/passport" className="btn btn-outline mt-7">See a full Passport</Link>
          </div>
          <SampleRecord />
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl">Avorria Care: a year of servicing, paid monthly</h2>
            <p className="mt-3 text-lg text-muted">
              Two plans, priced per bike. Care isn't open yet, so join the list to hear first.
            </p>
          </div>
          <CarePlans />
          <Link href="/memberships#join" className="btn btn-primary mt-8">Join the Care list</Link>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:px-12 lg:py-20">
          <div>
            <h2 className="font-display text-3xl">There's a small shop on board too</h2>
            <p className="mt-3 max-w-sm text-muted">The workshop comes first. But if you're low on sealant or gels, you needn't make another trip.</p>
            <Link href="/van-shop" className="btn btn-outline mt-7">See the van shop</Link>
          </div>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {SHELVES.map((s) => (
              <li key={s.id} className="border-t border-line py-5">
                <h3 className="text-xl">{s.name}</h3>
                <p className="mt-1 text-muted">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="theme-dark bg-page">
        <div className="mx-auto grid max-w-[1360px] lg:grid-cols-2">
          <div className="relative min-h-[300px] lg:min-h-[480px]">
            <Image
              src={PHOTOS.vanOffice.src}
              alt={PHOTOS.vanOffice.alt}
              style={{ objectPosition: PHOTOS.vanOffice.focus }}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="self-center px-5 py-14 sm:px-8 lg:px-16">
            <h2 className="font-display text-3xl sm:text-4xl">One van, a whole car park of bikes</h2>
            <p className="mt-4 max-w-lg text-lg text-muted">
              We run service days for employers, clubs and hire fleets. You give us a parking space
              and a list of bikes. Each one gets its own record, and a tag riders can scan to report a fault.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/workplace" className="btn btn-primary">Plan a workplace day</Link>
              <Link href="/fleet-maintenance" className="btn btn-outline">Fleet servicing</Link>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <h2 className="font-display text-3xl sm:text-4xl">Where we go</h2>
          <ul className="mt-8 grid grid-cols-2 border-t border-ink sm:grid-cols-4">
            {SERVICE_AREAS.map((area) => (
              <li key={area.slug} className="border-b border-line">
                <Link href={`/areas/${area.slug}`} className="block py-4 pr-4 hover:underline">
                  <span className="text-lg">{area.name}</span>
                  <span className="block text-sm text-muted">
                    {area.travelFeePence === 0 ? "No travel charge" : `${formatGBP(area.travelFeePence)} travel`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
