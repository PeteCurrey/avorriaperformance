const ROWS = [
  ["Pool bike 01", "Ready to ride", "Gears set, tyres inflated"],
  ["Pool bike 02", "Ready to ride", "New brake pads fitted"],
  ["Pool bike 03", "Ride, but plan ahead", "Chain at 0.4%, change next visit"],
  ["Cargo bike 01", "Off the road", "Cracked rim, replacement quoted"],
] as const;

const DOT: Record<string, string> = {
  "Ready to ride": "bg-livery",
  "Ride, but plan ahead": "border-2 border-livery",
  "Off the road": "bg-ink",
};

/** An example of the end-of-day report. Always labelled as a sample. */
export function SampleSummary() {
  return (
    <figure className="rounded-card self-start overflow-hidden border border-line bg-raised shadow-[0_24px_60px_-30px_rgb(27_29_31/0.45)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-6 py-5">
        <p className="font-display text-xl">End-of-day summary</p>
        <p className="text-sm text-muted">Sample, not a real client</p>
      </div>
      <ul className="px-6">
        {ROWS.map(([bike, status, note]) => (
          <li key={bike} className="grid gap-x-4 border-b border-line py-4 last:border-0 sm:grid-cols-[1fr_1.4fr]">
            <span className="font-semibold">{bike}</span>
            <span>
              <span className="flex items-center gap-2 font-semibold"><span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${DOT[status]}`} />{status}</span>
              <span className="text-muted">{note}</span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="border-t border-line bg-panel px-6 py-4 text-[15px]">2 ready, 1 to watch, 1 off the road</figcaption>
    </figure>
  );
}
