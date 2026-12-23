import Link from "next/link";
import { PassportQrCode } from "@/components/passport/PassportQrCode";
import { READING_LABEL, type PassportRecord, type Readings } from "@/lib/control/jobs";
import { BIKE_LABEL } from "@/lib/chat/types";
import { niceDate } from "@/lib/dates";

/** What anyone with the link sees: the bike and its work, never the owner. */
export function PassportView({ id, record }: { id: string; record: PassportRecord }) {
  const latest = record.entries[0];
  return (
    <div className="mx-auto max-w-[1000px] px-5 py-12 sm:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-muted">Bike Passport {id}</p>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">{record.bike}</h1>
          <p className="mt-3 text-lg text-muted">{BIKE_LABEL[record.type]}. {record.entries.length} {record.entries.length === 1 ? "visit" : "visits"} on record</p>
        </div>
        <PassportQrCode passportId={id} />
      </div>
      {latest?.dueNext && <p className="rounded-card mt-8 border-l-4 border-livery bg-raised p-5 text-lg">Due next: {latest.dueNext}</p>}
      <h2 className="font-display mt-12 text-2xl">Service history</h2>
      <ol className="mt-4 border-t border-ink">
        {record.entries.map((e) => (
          <li key={e.jobReference} className="grid gap-5 border-b border-line py-8 md:grid-cols-[12rem_1fr]">
            <p className="text-muted">{niceDate(e.date, { day: "numeric", month: "long", year: "numeric" })}</p>
            <div>
              <h3 className="font-display text-xl">{e.service}</h3>
              <p className="mt-2 whitespace-pre-line">{e.workDone}</p>
              {e.parts.length > 0 && <p className="mt-3 text-muted">Parts fitted: {e.parts.join(", ")}</p>}
              {Object.values(e.readings).some(Boolean) && (
                <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {(Object.keys(READING_LABEL) as Array<keyof Readings>).map((k) => e.readings[k] && <div key={k} className="border-t border-line pt-3"><dt className="text-sm text-muted">{READING_LABEL[k]}</dt><dd className="font-display mt-1 text-xl">{e.readings[k]}</dd></div>)}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ol>
      <Link href="/book" className="btn btn-primary mt-10">Book its next visit</Link>
    </div>
  );
}
