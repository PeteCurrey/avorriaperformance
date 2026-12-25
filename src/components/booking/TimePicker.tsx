"use client";

import { useEffect, useState } from "react";
import type { SlotAnswer } from "@/lib/control/slots";
import { niceDate } from "@/lib/dates";

/** Free times for a visit this long. Null until the first answer, and if it can't be reached. */
export function useSlots(date: string, minutes: number, check = 0) {
  const [state, setState] = useState<{ key: string; answer: SlotAnswer | null }>({ key: "", answer: null });
  const key = `${date}|${minutes}|${check}`;
  useEffect(() => {
    if (minutes < 1) return;
    const ask = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/slots?minutes=${minutes}${/^\d{4}-\d{2}-\d{2}$/.test(date) ? `&date=${date}` : ""}`, { signal: ask.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((answer) => setState({ key: `${date}|${minutes}|${check}`, answer }))
        .catch(() => !ask.signal.aborted && setState({ key: `${date}|${minutes}|${check}`, answer: null }));
    }, 150);
    return () => {
      clearTimeout(timer);
      ask.abort();
    };
  }, [date, minutes, check]);
  return { slots: state.answer, loading: state.key !== key };
}

export function TimePicker({ id, date, slots, loading, value, onChange, blocked }: { id: string; date: string; slots: SlotAnswer; loading: boolean; value: string; onChange: (time: string) => void; blocked?: boolean }) {
  const group = (label: string, times: string[]) =>
    times.length > 0 && (
      <div key={label}>
        <p className="text-sm text-muted">{label}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {times.map((t) => (
            <label key={t} className="rounded-card relative flex min-h-11 cursor-pointer items-center border border-line bg-page px-4 transition-colors hover:border-accent has-checked:border-accent-fill has-checked:bg-accent-fill has-checked:text-on-fill has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
              <input type="radio" name={id} value={t} required checked={value === t} onChange={() => onChange(t)} className="absolute inset-0 cursor-pointer opacity-0" />
              {t}
            </label>
          ))}
        </div>
      </div>
    );
  return (
    <fieldset aria-busy={loading}>
      <legend className="mono-label mb-2 text-ink">Arrival time</legend>
      {!date || blocked ? (
        <p className="text-muted">Pick a day to see the free times.</p>
      ) : loading ? (
        <p role="status" className="text-muted">Checking the diary…</p>
      ) : slots.times.length ? (
        <div className="space-y-4">
          {group("Morning", slots.times.filter((t) => t < "12:00"))}
          {group("Afternoon", slots.times.filter((t) => t >= "12:00"))}
        </div>
      ) : (
        <p role="status" className="border-l-4 border-livery pl-3">
          There's no gap long enough on {niceDate(date)}. {slots.soonest.length ? "Try one of the soonest times, or another day." : "Try another day."}
        </p>
      )}
    </fieldset>
  );
}
