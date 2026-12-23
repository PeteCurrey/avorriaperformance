const WEAR = [
  { part: "Chain", reading: "0.4% stretch", limit: "Replace at 0.5%", used: 80 },
  { part: "Front pads", reading: "1.9 mm left", limit: "Replace at 1.0 mm", used: 55 },
  { part: "Rear pads", reading: "1.2 mm left", limit: "Replace at 1.0 mm", used: 90 },
  { part: "Front rotor", reading: "1.70 mm", limit: "Replace at 1.5 mm", used: 33 },
];

/** Illustrative Bike Passport entry. Labelled as a sample wherever it appears. */
export function SampleRecord() {
  return (
    <figure className="rounded-card overflow-hidden border border-line bg-raised shadow-[0_24px_60px_-30px_rgb(27_29_31/0.45)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-6 py-5">
        <p className="font-display text-xl">Gravel bike, 56 cm</p>
        <p className="text-sm text-muted">Sample record</p>
      </div>
      <div className="px-6 py-5">
        <p className="mono-label">Wear readings from the last visit</p>
        <ul className="mt-4 space-y-4">
          {WEAR.map((w) => (
            <li key={w.part}>
              <div className="flex justify-between gap-4 text-[15px]">
                <span className="font-semibold">{w.part}</span>
                <span className="font-mono">{w.reading}</span>
              </div>
              <div className="mt-1.5 h-2 bg-panel" aria-hidden="true">
                <div className={`h-full ${w.used >= 75 ? "bg-ink" : "bg-livery"}`} style={{ width: `${w.used}%` }} />
              </div>
              <p className="mt-1 text-sm text-muted">{w.limit}</p>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="border-t border-line px-6 py-5">
        <p className="font-semibold">Next: chain and rear pads</p>
        <p className="text-[15px] text-muted">
          Changing the chain now protects a cassette that costs several times more.
        </p>
      </figcaption>
    </figure>
  );
}
