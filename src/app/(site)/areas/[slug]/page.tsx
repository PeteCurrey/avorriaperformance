import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo, Points, WRAP } from "@/components/content/Blocks";
import { CoverageMap } from "@/components/content/CoverageMap";
import type { PhotoId } from "@/data/photos";
import { getAreaBySlug, getPublishedAreas } from "@/data/areas";
import { CALL_OUT_NOTE, formatGBP, getPublishedServices, priceLabel } from "@/data/services";

const PHOTO: Record<string, [PhotoId, PhotoId]> = {
  sheffield: ["vanSunrise", "brakes"],
  rotherham: ["vanRoad", "gears"],
  doncaster: ["roadRider", "chain"],
  barnsley: ["trailRider", "wheel"],
  chesterfield: ["riders", "torque"],
  worksop: ["vanEvent", "roadBike"],
  nottingham: ["vanOffice", "stem"],
  derby: ["vanRideDay", "ebike"],
};

const VISIT = [
  { title: "Before", body: "You pick a day and see the labour price. We confirm the time by email or phone." },
  { title: "On the day", body: "We need a normal parking space with room to open the side door. The van has its own power and light." },
  { title: "While we work", body: "Get on with your day, but stay reachable. We'll call if a part needs your yes." },
  { title: "Afterwards", body: "We show you what we found, and the readings go in the bike's Passport." },
];

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPublishedAreas().map((area) => ({ slug: area.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const area = getAreaBySlug((await params).slug);
  if (!area) return {};
  return {
    title: `Mobile bike servicing in ${area.name}`,
    description: `Bike servicing at your home or work in ${area.name}. We cover ${area.summary.replace(/\.$/, "")}. ${area.leadTimeDescription}`,
    alternates: { canonical: `/areas/${area.slug}` },
  };
}

export default async function AreaDetailPage({ params }: Props) {
  const area = getAreaBySlug((await params).slug);
  if (!area) notFound();
  const services = getPublishedServices().slice(0, 6);

  const photos = PHOTO[area.slug] ?? ["vanRoad", "vanInterior"];

  return (
    <>
      <PageHero
        photo={photos[0]}
        title={`Mobile bike servicing in ${area.name}`}
        intro={`${area.summary} ${area.localContext} ${area.workshopNotes}`}
        crumbs={[{ label: "Areas", href: "/areas" }, { label: area.name }]}
        aside={
        <dl className="rounded-card border border-line bg-panel/95 p-6 sm:p-8">
          <dt className="mono-label text-muted">Travel</dt>
          <dd className="font-display mt-1 text-2xl">{area.leadTimeDescription}</dd>
          <dt className="mono-label mt-6 text-muted">Call-out</dt>
          <dd className="mt-1 text-lg">{CALL_OUT_NOTE}</dd>
          <dt className="mono-label mt-6 text-muted">Smallest booking</dt>
          <dd className="font-display mt-1 text-2xl">{formatGBP(area.minimumBookingPence)}</dd>
          <dt className="mono-label mt-6 text-muted">Postcodes</dt>
          <dd className="mt-1">{area.postcodePrefixes.join(", ")}</dd>
        </dl>
        }
      >
        <Link href="/book" className="btn btn-primary">Book in {area.name}</Link>
      </PageHero>
      <section className="border-t border-line bg-raised">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12">
          <h2 className="font-display text-3xl">Prices in {area.name}</h2>
          <ul className="mt-6 border-t border-ink">
            {services.map((s) => (
              <li key={s.slug} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                <span>
                  <Link href={s.routePath} className="font-display text-lg underline-offset-4 hover:underline">{s.name}</Link>
                  <span className="block text-muted">{s.shortTagline}</span>
                </span>
                <span className="font-display shrink-0 text-lg">{priceLabel(s)}</span>
              </li>
            ))}
          </ul>
          <Link href="/services" className="btn btn-outline mt-8">See every service</Link>
        </div>
      </section>
      <section>
        <div className={`${WRAP} grid gap-12 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display text-3xl">Where we work in {area.name}</h2>
            <ul className="mt-6">
              {area.popularCorridors.map((x) => (
                <li key={x} className="border-t border-line py-3 text-lg">{x.replace("&", "and")}</li>
              ))}
            </ul>
            <p className="mt-4 text-muted">Not on the list? If your postcode starts with one of ours, we come to you.</p>
            <Photo id={photos[1]} className="mt-10 aspect-[3/2]" />
          </div>
          <CoverageMap current={area.slug} />
        </div>
      </section>
      <section className="border-t border-line bg-panel">
        <div className={`${WRAP} py-14 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl">What to expect</h2>
          <Points items={VISIT} columns={4} />
        </div>
      </section>
    </>
  );
}
