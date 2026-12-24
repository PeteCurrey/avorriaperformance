import { STATE_LABEL, type Fault, type FleetState } from "@/lib/control/fleet";
import { FAULT_KINDS } from "@/lib/control/labels";
import type { Row } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

const TONE: Record<FleetState, string> = { off: "bg-[#f1d3cb] text-[#5b1d0e]", attention: "bg-[#f3e3c3] text-[#4a3305]", clear: "bg-[#dfe6cd] text-[#2f3a12]" };

export const StateTag = ({ state }: { state: FleetState }) => <span className={`rounded-card inline-block whitespace-nowrap px-2.5 py-0.5 text-sm ${TONE[state]}`}>{STATE_LABEL[state]}</span>;

const DAY = { day: "numeric", month: "long", year: "numeric" } as const;

export function FaultLine({ fault: { id, data: f } }: { fault: Row<Fault> }) {
  return (
    <div className="flex flex-wrap gap-4">
      {f.photoId && (
        // eslint-disable-next-line @next/next/no-img-element -- private, so it can't go through the image optimiser
        <a href={`/api/photos/${f.photoId}?fault=${id}`} target="_blank" rel="noreferrer"><img src={`/api/photos/${f.photoId}?fault=${id}`} alt="The fault, taken by the rider" loading="lazy" className="rounded-card h-20 w-28 object-cover" /></a>
      )}
      <div className="min-w-0 flex-1">
        <p>{FAULT_KINDS[f.kind]}{!f.rideable && ", not to be ridden"}</p>
        {f.text && <p className="whitespace-pre-line break-words text-muted">"{f.text}"</p>}
        <p className="text-sm text-muted">{[f.reporter && `Reported by ${f.reporter}`, niceDate(f.at, DAY), f.status === "booked" && `on visit ${f.jobRef}`].filter(Boolean).join(", ")}</p>
        {f.closed && <p className="text-sm">{f.closed.how}. {f.closed.who}, {niceDate(f.closed.at, DAY)}</p>}
      </div>
    </div>
  );
}
