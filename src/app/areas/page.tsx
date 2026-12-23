import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PostcodeCheck } from "@/components/booking/PostcodeCheck";
import { PageHead } from "@/components/layout/PageHead";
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
      <PageHead title="Where we go, and what travel costs" intro={`We're starting with eight towns and cities. ${CALL_OUT_NOTE} Travel, where there is any, is on top.`} />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="max-w-xl"><PostcodeCheck /></div>
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image src="/images/van-moorland.jpg" alt="The Avorria van parked beside a moorland road with its side door open" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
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
                  <span className="shrink-0 font-semibold">{a.travelFeePence ? `${formatGBP(a.travelFeePence)} travel` : "No travel charge"}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
