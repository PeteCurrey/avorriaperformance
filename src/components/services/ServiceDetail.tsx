import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Photo, QuestionList, Steps, WRAP } from "@/components/content/Blocks";
import { WearGuide } from "@/components/content/WearGuide";
import { SERVICE_GUIDES } from "@/data/service-guides";
import { getAsset } from "@/data/assets";
import { CANCEL_SHORT } from "@/data/terms";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_NOTE, formatGBP, priceLabel } from "@/data/services";
import type { ServiceItem } from "@/types/domain";

/** Services where wear readings decide what gets replaced. */
const MEASURED = ["essential-check", "essential-service", "standard-service", "complete-service", "performance-overhaul", "brake-bleeding", "drivetrain", "e-bike"];

export function ServiceDetail({
  service,
  parent,
  related,
}: {
  service: ServiceItem;
  parent: { label: string; href: string };
  related: ServiceItem[];
}) {
  const byJob = service.pricePence === 0;
  const sections = [...new Set(service.optionalExtras.map((x) => x.section))];
  const guide = SERVICE_GUIDES[service.slug];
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
            {service.estimatedDurationMinutes > 0 && (
              <span className="text-muted">labour, about {service.estimatedDurationMinutes} minutes</span>
            )}
          </p>
          <Link href={`/book?service=${service.slug}`} className="btn btn-primary mt-6">
            Book this service
          </Link>
          <p className="mt-4 text-sm text-muted">Parts are extra. We show you the price and only fit them if you agree.
            {service.pricePence < CALL_OUT_FREE_FROM_PENCE && ` ${CALL_OUT_NOTE}`}{" "}
            {CANCEL_SHORT} <Link href="/terms" className="underline">Booking terms</Link>
          </p>
        </div>
        <div className="rounded-card relative aspect-[4/3] overflow-hidden">
          <Image src={asset.src} alt={asset.alt} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>

      {byJob && (
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-[1360px] gap-x-16 gap-y-12 px-5 py-14 sm:px-8 md:grid-cols-2 lg:px-12 lg:py-20">
            {sections.map((section) => (
              <div key={section}>
                <h2 className="font-display text-2xl">{section}</h2>
                <ul className="mt-5">
                  {service.optionalExtras.filter((x) => x.section === section).map((x) => (
                    <li key={x.id} className="flex justify-between gap-4 border-t border-line py-3">
                      <span>
                        {x.name}
                        {x.description && <span className="block text-sm text-muted">{x.description}</span>}
                      </span>
                      <span className="shrink-0 font-semibold">{formatGBP(x.pricePence)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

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
            {service.optionalExtras.length > 0 && !byJob && (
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

      {guide && (
        <>
          <section>
            <div className={`${WRAP} grid gap-12 py-14 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
              <div>
                <Photo id={guide.photo} className="aspect-[4/3]" />
                <h2 className="font-display mt-10 text-3xl">Book it if</h2>
                <ul className="mt-5">
                  {guide.signs.map((x) => (
                    <li key={x} className="border-t border-line py-3 text-lg">{x}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="font-display mb-6 text-3xl">How it goes</h2>
                <Steps items={guide.steps} />
                <h2 className="font-display mb-5 mt-10 text-3xl">Good to know</h2>
                <QuestionList items={guide.questions} />
              </div>
            </div>
          </section>
          {MEASURED.includes(service.slug) && (
            <section className="border-t border-line bg-panel">
              <div className={`${WRAP} py-14 lg:py-20`}>
                <h2 className="font-display text-3xl">When we'd change a part</h2>
                <p className="mb-8 mt-3 max-w-2xl text-lg text-muted">
                  You see the reading and the limit side by side, so it's your decision and not a sales pitch.
                </p>
                <WearGuide />
              </div>
            </section>
          )}
        </>
      )}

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
