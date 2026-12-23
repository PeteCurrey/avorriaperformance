import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import Link from "next/link";
import { PostcodeCheck } from "@/components/booking/PostcodeCheck";
import { Photo, PhotoBand, Points, WRAP } from "@/components/content/Blocks";
import { CoverageMap } from "@/components/content/CoverageMap";
import { getPublishedAreas } from "@/data/areas";
import { CALL_OUT_NOTE, formatGBP } from "@/data/services";

export const metadata: Metadata = {
  title: "Areas we cover",
  description: "Mobile bike servicing in Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby, with travel charges for each.",
  alternates: { canonical: "/areas" },
};

export default function AreasPage() {
  const areas = getPublishedAreas();
  return (
    <>
      <PageHero photo="roadRider" size="half" title="Where we go, and what travel costs" intro={`We're starting with eight towns and cities. ${CALL_OUT_NOTE} Travel, where there is any, is on top.`} />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="max-w-xl"><PostcodeCheck /></div>
            <Photo id="vanMoorland" className="mt-8 aspect-[3/2]" priority />
          </div>
          <CoverageMap />
        </div>
        {["South Yorkshire", "East Midlands"].map((region) => (
          <section key={region} className="mt-14 grid gap-6 lg:grid-cols-[1fr_2.4fr] lg:gap-12">
            <h2 className="font-display text-3xl">{region}</h2>
            <ul className="border-t border-ink">
              {areas.filter((a) => a.region === region).map((a) => (
                <li key={a.slug} className="flex items-baseline justify-between gap-6 border-b border-line py-5">
                  <div>
                    <Link href={`/areas/${a.slug}`} className="font-display text-xl underline-offset-4 hover:underline">{a.name}</Link>
                    <p className="mt-1 text-muted">{a.summary}</p>
                  </div>
                  <span className="shrink-0">{a.travelFeePence ? `${formatGBP(a.travelFeePence)} travel` : "No travel charge"}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} py-14 lg:py-20`}>
          <h2 className="font-display mb-8 text-3xl">How the charges work</h2>
          <Points
            items={[
              { title: "Travel", body: "Free near our base. Further out it's £10 or £15, whatever the job. In Doncaster, Barnsley and Worksop it's waived at £150 of labour, or for two or more bikes." },
              { title: "Call-out", body: `${CALL_OUT_NOTE} It's one charge per visit, so doing two bikes together often clears it.` },
              { title: "Smallest booking", body: "Further from base there's a higher minimum, so a long drive is worth it for both of us. Each area page shows its own." },
            ]}
          />
        </div>
      </section>
      <PhotoBand id="vanRoad" title="Not in your area yet?">
        <p>We're adding places one at a time, once each one runs well. Tell us where you are and we'll know where to look next.</p>
        <Link href="/contact" className="btn btn-primary mt-6">Ask for your area</Link>
      </PhotoBand>
    </>
  );
}
