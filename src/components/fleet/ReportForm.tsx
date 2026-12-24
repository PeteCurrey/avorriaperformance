"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { reportFaultAction, type ScanResult } from "@/app/scan/[code]/actions";
import { FAULT_KINDS } from "@/lib/control/labels";
import { shrink } from "@/lib/shrink";

const RIDE = [["yes", "Yes, it's safe to ride"], ["no", "No, don't ride it"], ["unsure", "I'm not sure"]] as const;

const choice = "flex min-h-14 cursor-pointer items-center gap-3 rounded-card border border-line bg-raised px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-panel";

export function ReportForm({ code }: { code: string }) {
  const [kind, setKind] = useState("");
  const [photo, setPhoto] = useState<{ jpeg: string; name: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<ScanResult>({});
  const [sending, start] = useTransition();

  async function pick(file?: File) {
    if (!file) return;
    setResult({});
    setReading(true);
    try {
      setPhoto({ jpeg: await shrink(file), name: file.name });
    } catch {
      setResult({ error: "We can't read that photo. Take another, or send it without one." });
    } finally {
      setReading(false);
    }
  }

  if (result.done) {
    return (
      <div role="status" className="rounded-card mt-8 border-l-4 border-livery bg-raised p-6">
        <h2 className="font-display text-2xl">Thanks, that's reported</h2>
        <p className="mt-3 text-lg">{result.done.rideable ? "It's on the list for whoever looks after the bikes." : "Please don't ride it. Leave it where nobody else will pick it up."}</p>
      </div>
    );
  }

  return (
    <form
      className="mt-8 space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          setResult(await reportFaultAction(code, photo?.jpeg ?? null, form).catch(() => ({ error: "That didn't send. Check your signal and try again." })));
        });
      }}
    >
      <fieldset>
        <legend className="font-display text-2xl">What's wrong?</legend>
        <div className="mt-4 grid gap-2">
          {Object.entries(FAULT_KINDS).map(([k, label]) => (
            <label key={k} className={choice}><input type="radio" name="kind" value={k} required onChange={() => setKind(k)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" />{label}</label>
          ))}
        </div>
        {kind === "electric" && <p role="alert" className="mt-3 border-l-4 border-red-600 pl-3">If the battery is hot, swollen, smoking or smells odd, move away from it and call 999. Don't charge it or bring it indoors.</p>}
      </fieldset>
      <fieldset>
        <legend className="font-display text-2xl">Can it be ridden?</legend>
        <div className="mt-4 grid gap-2">{RIDE.map(([v, label]) => <label key={v} className={choice}><input type="radio" name="ride" value={v} required className="h-5 w-5 shrink-0 accent-[var(--accent)]" />{label}</label>)}</div>
      </fieldset>
      <div>
        <label htmlFor="text" className="font-display text-2xl">Tell us more <span className="text-lg text-muted">(optional)</span></label>
        <textarea id="text" name="text" rows={3} maxLength={500} className="field mt-3" />
      </div>
      <div>
        <label className={`btn btn-outline w-full cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${reading ? "opacity-60" : ""}`}>
          <Camera className="h-5 w-5" aria-hidden="true" /> {reading ? "Reading the photo…" : photo ? "Change the photo" : "Add a photo"}
          <input type="file" accept="image/*" disabled={reading || sending} onChange={(e) => pick(e.target.files?.[0])} className="sr-only" />
        </label>
        {photo && <p className="mt-2 text-muted">Photo added. <button type="button" onClick={() => setPhoto(null)} className="min-h-11 underline underline-offset-4">Remove it</button></p>}
      </div>
      <div>
        <label htmlFor="reporter" className="mono-label">Your first name (optional)</label>
        <input id="reporter" name="reporter" maxLength={60} autoComplete="given-name" className="field mt-2" />
      </div>
      {result.error && <p role="alert" className="border-l-4 border-red-600 pl-3">{result.error}</p>}
      <button type="submit" disabled={sending || reading} className="btn btn-primary w-full disabled:opacity-60">{sending ? "Sending…" : "Send report"}</button>
      <p className="text-sm text-muted">This goes to whoever looks after the bike and to Avorria, who service it. Keep faces out of the photo. <Link href="/privacy#tags" target="_blank" className="underline">Privacy</Link></p>
    </form>
  );
}
