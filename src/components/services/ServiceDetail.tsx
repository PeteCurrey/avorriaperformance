import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { getAsset } from "@/data/assets";
import { formatGBP } from "@/data/services";
import type { ServiceItem } from "@/types/domain";

export function priceLabel(s: ServiceItem) {
  return `${s.priceType === "from" ? "From " : ""}${formatGBP(s.pricePence)}`;
}

export function ServiceDetail({
  service,
  parent,
  related,
}: {
  service: ServiceItem;
  parent: { label: string; href: string };
  related: ServiceItem[];
}) {
  const asset = getAsset(service.imageAssetId);

  return (
    <>
      <section className="mx-auto grid max-w-[1360px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-12 lg:py-16">
        <div>
          <Breadcrumbs items={[parent, { label: service.name }]} />
          <h1 className="font-display text-4xl sm:text-6xl">{service.name}</h1>
          <p className="mt-5 max-w-lg text-lg text-muted">{service.description}</p>
          <p className="mt-8 flex items-baseline gap-3">
            <span className="font-display text-4xl">{priceLabel(service)}</span>
            <span className="text-muted">labour, about {service.estimatedDurationMinutes} minutes</span>
          </p>
          <Link href={`/book?service=${service.slug}`} className="btn btn-primary mt-6">
            Book this service
          </Link>
          <p className="mt-4 text-sm text-muted">Parts are extra. We show you the price and only fit them if you agree.</p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden">
          <Image src={asset.src} alt={asset.alt} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className="mx-auto grid max-w-[1360px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.3fr_1fr] lg:gap-20 lg:px-12 lg:py-20">
          <div>
            <h2 className="font-display text-3xl">What we do</h2>
            <ul className="mt-6">
              {service.includedChecks.map((item) => (
                <li key={item} className="flex gap-3 border-t border-line py-4 text-lg">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-12">
            {service.optionalExtras.length > 0 && (
              <div>
                <h2 className="font-display text-2xl">Add to it</h2>
                <ul className="mt-5">
                  {service.optionalExtras.map((x) => (
                    <li key={x.id} className="flex justify-between gap-4 border-t border-line py-3">
                      <span>
                        <span className="font-semibold">{x.name}</span>
                        <span className="block text-sm text-muted">{x.description}</span>
                      </span>
                      {x.pricePence > 0 && <span className="shrink-0 font-semibold">+{formatGBP(x.pricePence)}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h2 className="font-display text-2xl">Not included</h2>
              <ul className="mt-5 text-muted">
                {service.serviceExclusions.map((x) => (
                  <li key={x} className="border-t border-line py-3">{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12">
          <h2 className="font-display text-2xl">Other services</h2>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-3">
            {related.map((s) => (
              <li key={s.slug} className="border-t border-ink py-4">
                <Link href={s.routePath} className="flex justify-between gap-4 font-semibold hover:text-accent">
                  {s.name} <span className="shrink-0">{priceLabel(s)}</span>
                </Link>
                <p className="mt-1 text-sm text-muted">{s.shortTagline}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
