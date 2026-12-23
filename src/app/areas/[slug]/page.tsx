import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getAreaBySlug, getPublishedAreas } from "@/data/areas";
import { CALL_OUT_NOTE, formatGBP, getPublishedServices, priceLabel } from "@/data/services";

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
  const services = getPublishedServices().slice(0, 4);

  return (
    <>
      <section className="mx-auto grid max-w-[1360px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.4fr_1fr] lg:gap-20 lg:px-12 lg:py-16">
        <div>
          <Breadcrumbs items={[{ label: "Areas", href: "/areas" }, { label: area.name }]} />
          <h1 className="font-display text-4xl sm:text-6xl">Mobile bike servicing in {area.name}</h1>
          <p className="mt-5 max-w-xl text-lg">{area.summary}</p>
          <p className="mt-3 max-w-xl text-lg text-muted">{area.localContext} {area.workshopNotes}</p>
          <Link href="/book" className="btn btn-primary mt-8">Book in {area.name}</Link>
        </div>
        <dl className="self-start bg-raised p-6 sm:p-8">
          <dt className="mono-label text-muted">Travel</dt>
          <dd className="font-display mt-1 text-2xl">{area.leadTimeDescription}</dd>
          <dt className="mono-label mt-6 text-muted">Call-out</dt>
          <dd className="mt-1 text-lg">{CALL_OUT_NOTE}</dd>
          <dt className="mono-label mt-6 text-muted">Smallest booking</dt>
          <dd className="font-display mt-1 text-2xl">{formatGBP(area.minimumBookingPence)}</dd>
          <dt className="mono-label mt-6 text-muted">Postcodes</dt>
          <dd className="mt-1">{area.postcodePrefixes.join(", ")}</dd>
        </dl>
      </section>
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
    </>
  );
}
