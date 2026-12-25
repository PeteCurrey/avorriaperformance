"use client";

import { useState } from "react";
import { HANDOVER_LABEL, type Handover } from "@/lib/control/labels";

/** Who we get the bike from. Fills in `handover` and `handoverNote` in whatever form it's put in. */
export function HandoverFields({ id = "handover", how: first = "meet", note = "" }: { id?: string; how?: Handover; note?: string }) {
  const [how, setHow] = useState<Handover>(first);
  return (
    <fieldset>
      <legend className="mono-label mb-2 text-ink">Will someone be there?</legend>
      <div className="grid gap-2">
        {(Object.keys(HANDOVER_LABEL) as Handover[]).map((k) => (
          <label key={k} className="rounded-card flex min-h-11 cursor-pointer items-center gap-3 border border-line bg-page px-4 py-2 has-checked:border-accent">
            <input type="radio" name="handover" value={k} checked={how === k} onChange={() => setHow(k)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" />
            {HANDOVER_LABEL[k]}
          </label>
        ))}
      </div>
      {how !== "meet" && (
        <div className="mt-4">
          <label htmlFor={`${id}-note`} className="mono-label text-ink">Where will we find it?</label>
          <input id={`${id}-note`} name="handoverNote" required minLength={3} maxLength={300} defaultValue={note} aria-describedby={`${id}-help`} placeholder={how === "leave" ? "Green shed, left of the house" : "Front desk, ask for the bike in your name"} className="field mt-2" />
          <p id={`${id}-help`} className="mt-2 text-sm text-muted">Please don't write a door or lock code here. We'll ring you for it. We photograph the bike when we arrive and when we put it back, and we'll need you on the phone in case a part needs a yes.</p>
        </div>
      )}
    </fieldset>
  );
}
