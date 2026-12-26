export function Bars({ rows }: { rows: Array<{ label: string; value: number; show: string }> }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <dl>
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[8rem_1fr_auto] items-center gap-4 border-t border-line py-3 first:border-0">
          <dt>{r.label}</dt>
          <dd aria-hidden="true" className="h-2.5"><span className="block h-full rounded-r-[4px] bg-livery" style={{ width: `${(r.value / top) * 100}%` }} /></dd>
          <dd className="text-right">{r.show}</dd>
        </div>
      ))}
    </dl>
  );
}
