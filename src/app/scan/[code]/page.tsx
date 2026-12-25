import type { Metadata } from "next";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { ReportForm } from "@/components/fleet/ReportForm";
import { scan } from "@/lib/control/fleet";
import { FAULT_KINDS } from "@/lib/control/labels";
import { niceDate } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Report a fault", robots: { index: false, follow: false }, referrer: "same-origin" };

/** Opened by scanning the tag on a bike. Shows the bike and what's wrong, never who owns it or what anyone typed. */
export default async function ScanPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const found = await scan(code).catch(() => undefined);
  const off = found?.faults.some((f) => !f.data.rideable);
  return (
    <main className="mx-auto w-full max-w-[560px] flex-1 px-5 py-8">
      <AvorriaWordmark className="h-[18px]" />
      {!found ? (
        <>
          <h1 className="font-display mt-10 text-4xl">{found === null ? "We don't know this tag" : "That didn't load"}</h1>
          <p className="mt-4 text-lg text-muted">{found === null ? "It may have been replaced. If something's wrong with the bike, don't ride it, and tell whoever looks after it." : "Check your signal and try again. If something's wrong with the bike, don't ride it."}</p>
        </>
      ) : (
        <>
          <h1 className="font-display mt-10 text-4xl">{found.bike.label || found.bike.name}</h1>
          {found.bike.label && <p className="mt-2 text-lg text-muted">{found.bike.name}</p>}
          {off && (
            <div className="rounded-card mt-6 bg-[#f1d3cb] p-5 text-[#5b1d0e]">
              <p className="text-xl">Don't ride this bike</p>
              <p className="mt-1">Someone has reported a fault, and it hasn't been fixed yet.</p>
            </div>
          )}
          {found.faults.length > 0 && (
            <div className="mt-6">
              <h2 className="mono-label">Already reported</h2>
              <ul className="mt-2">{found.faults.map((f) => <li key={f.id} className="flex justify-between gap-4 border-t border-line py-3"><span>{FAULT_KINDS[f.data.kind]}</span><span className="text-muted">{niceDate(f.data.at, { day: "numeric", month: "long" })}</span></li>)}</ul>
            </div>
          )}
          <ReportForm code={code} />
        </>
      )}
    </main>
  );
}
