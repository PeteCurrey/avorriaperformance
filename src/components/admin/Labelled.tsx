import type { ReactNode } from "react";

export function Labelled({ id, label, children, hint }: { id: string; label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mono-label">{label}</label>
      <div className="mt-2">{children}</div>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}
