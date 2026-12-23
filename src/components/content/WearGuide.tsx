/** The limits we measure against, drawn as gauges. Figures are the common maker limits; the part's own marking wins. */
const GAUGES = [
  { part: "Chain", unit: "stretch", start: "New: 0%", change: "Change at 0.5%", end: "0.75%: the cassette is wearing too", mark: 66, note: "Older 8 to 10-speed chains can usually go to 0.75%." },
  { part: "Disc pads", unit: "material left", start: "New: about 2 mm", change: "Change at 1 mm", end: "0 mm: metal on the rotor", mark: 50, note: "Below that, heat builds up and stopping suffers." },
  { part: "Disc rotor", unit: "thickness", start: "New: 1.8 mm", change: "Change at 1.5 mm", end: "Thinner: can warp or crack", mark: 75, note: "The minimum is stamped on most rotors, and we go by that." },
];

export function WearGuide() {
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {GAUGES.map((g) => (
        <li key={g.part} className="rounded-card border border-line bg-raised p-6">
          <h3 className="font-display text-xl">
            {g.part} <span className="text-base font-normal tracking-normal text-muted">{g.unit}</span>
          </h3>
          <div className="relative mt-6 h-3" aria-hidden="true">
            <div className="rounded-card absolute inset-0 flex overflow-hidden">
              <div className="bg-livery" style={{ width: `${g.mark}%` }} />
              <div className="flex-1 bg-ink" />
            </div>
            <div className="absolute -inset-y-1.5 w-0.5 bg-page outline outline-1 outline-ink" style={{ left: `${g.mark}%` }} />
          </div>
          <p className="mt-4 font-semibold">{g.change}</p>
          <p className="mt-1 text-sm text-muted">{g.start}. {g.end}.</p>
          <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{g.note}</p>
        </li>
      ))}
    </ul>
  );
}
