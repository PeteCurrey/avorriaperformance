import Link from "next/link";
import { getPublishedAreas } from "@/data/areas";
import { formatGBP } from "@/data/services";

/** Town centres. Placed to scale, so the distances between them are real. */
const AT: Record<string, { lat: number; lng: number; left?: boolean }> = {
  sheffield: { lat: 53.381, lng: -1.47, left: true },
  rotherham: { lat: 53.43, lng: -1.357 },
  doncaster: { lat: 53.523, lng: -1.134 },
  barnsley: { lat: 53.553, lng: -1.483, left: true },
  chesterfield: { lat: 53.235, lng: -1.421, left: true },
  worksop: { lat: 53.302, lng: -1.124 },
  nottingham: { lat: 52.954, lng: -1.158 },
  derby: { lat: 52.922, lng: -1.476, left: true },
};
const KM = 6.6;
const point = ({ lat, lng }: { lat: number; lng: number }) => ({
  x: 172 + (lng + 1.483) * 66.5 * KM,
  y: 48 + (53.553 - lat) * 111.2 * KM,
});

export function CoverageMap({ current }: { current?: string }) {
  return (
    <figure className="theme-dark rounded-card overflow-hidden bg-panel">
      <svg viewBox="0 0 500 560" className="block w-full" role="group" aria-label="Map of the towns and cities we cover">
        <g stroke="var(--line)" strokeWidth="1" opacity="0.55">
          {[100, 200, 300, 400].map((x) => <line key={x} x1={x} x2={x} y1="0" y2="560" />)}
          {[112, 224, 336, 448].map((y) => <line key={y} x1="0" x2="500" y1={y} y2={y} />)}
        </g>
        {getPublishedAreas().map((a) => {
          const spot = AT[a.slug];
          if (!spot) return null;
          const { x, y } = point(spot);
          const on = a.slug === current;
          const free = a.travelFeePence === 0;
          return (
            <Link key={a.slug} href={`/areas/${a.slug}`} aria-label={`${a.name}, ${free ? "no travel charge" : `${formatGBP(a.travelFeePence)} travel`}`} aria-current={on ? "page" : undefined} className="group">
              <circle cx={x} cy={y} r="34" fill="var(--color-livery)" opacity={on ? 0.5 : 0.16} className="transition-opacity group-hover:opacity-50" />
              <circle cx={x} cy={y} r={on ? 8 : 6} fill={free ? "var(--accent)" : "var(--panel)"} stroke="var(--accent)" strokeWidth="2.5" />
              <text x={x + (spot.left ? -16 : 16)} y={y + 1} textAnchor={spot.left ? "end" : "start"} fill="var(--ink)" fontSize="18" fontWeight="600" className="group-hover:underline">{a.name}</text>
              <text x={x + (spot.left ? -16 : 16)} y={y + 20} textAnchor={spot.left ? "end" : "start"} fill="var(--muted)" fontSize="14">{free ? "Free travel" : `${formatGBP(a.travelFeePence)} travel`}</text>
            </Link>
          );
        })}
        <g transform="translate(366 538)">
          <line x1="0" x2={10 * KM} y1="0" y2="0" stroke="var(--ink)" strokeWidth="2" />
          <text x={10 * KM + 10} y="5" fill="var(--muted)" fontSize="14">10 km</text>
        </g>
      </svg>
      <figcaption className="border-t border-line px-6 py-4 text-sm text-muted">Pick a place to see its postcodes and prices. A filled dot means no travel charge.</figcaption>
    </figure>
  );
}
