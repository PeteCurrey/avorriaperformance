"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, X } from "lucide-react";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_NOTE, formatGBP } from "@/data/services";
import type { TriageResult } from "@/lib/ai/triage";
import { saveDeskNote } from "@/lib/desk-note";

const EXAMPLES = [
  "My gears skip when I stand up to climb",
  "The front brake lever pulls to the bar",
  "The fork feels harsh and leaves an oily ring",
];

const BIKE_TYPES = ["Road", "Gravel", "Mountain", "E-bike", "Commuter", "Cargo", "Kids"];

const RIDE_STATUS: Record<TriageResult["rideStatus"], { label: string; className: string }> = {
  ok: { label: "Fine to ride for now", className: "border-livery" },
  take_care: { label: "Ride gently until it's looked at", className: "border-amber-500" },
  stop: { label: "Don't ride it until it's been checked", className: "border-red-500" },
};

/** Shrinks a phone photo to something quick to send, and drops its location data. */
async function preparePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function WorkshopDesk({ aiEnabled }: { aiEnabled: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [description, setDescription] = useState("");
  const [bikeType, setBikeType] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TriageResult | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          bikeType: bikeType || undefined,
          photo: photo ? { mediaType: "image/jpeg", data: photo.split(",")[1] } : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) setResult(data);
      else setError(data.error ?? "That didn't work. Please try again.");
    } catch {
      setError("We couldn't reach the desk. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function book(r: TriageResult) {
    saveDeskNote(r.mechanicNote);
    router.push(`/book?service=${r.service.slug}`);
  }

  return (
    <div className="rounded-card grid overflow-hidden border border-line bg-page lg:grid-cols-2">
      <form onSubmit={submit} className="space-y-5 p-6 sm:p-8">
        <div>
          <label htmlFor="desk-description" className="mono-label block">
            What's it doing?
          </label>
          <textarea
            id="desk-description"
            required
            minLength={8}
            maxLength={1500}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="When it happens, what it sounds like, what you've tried"
            className="field mt-2"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setDescription(example)}
                className="border border-line px-3 py-2 text-left text-sm text-muted hover:border-ink hover:text-ink"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="desk-bike" className="mono-label block">
              Bike type
            </label>
            <select
              id="desk-bike"
              value={bikeType}
              onChange={(e) => setBikeType(e.target.value)}
              className="field mt-2 min-w-40"
            >
              <option value="">Not sure</option>
              {BIKE_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          {aiEnabled && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                tabIndex={-1}
                aria-label="Photo of the problem"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    setPhoto(await preparePhoto(file));
                    setError(null);
                  } catch {
                    setError("We couldn't open that photo. Try a JPEG or PNG.");
                  }
                }}
              />
              {photo ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview of an unsent photo */}
                  <img src={photo} alt="Your photo" className="h-12 w-16 object-cover" />
                  <button type="button" onClick={() => setPhoto(null)} className="inline-flex min-h-11 items-center gap-1 text-sm underline">
                    <X className="h-4 w-4" aria-hidden="true" /> Remove photo
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline">
                  <ImagePlus className="h-5 w-5" aria-hidden="true" /> Add a photo
                </button>
              )}
            </>
          )}
        </div>

        <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-70 sm:w-auto">
          {busy ? "Taking a look…" : "Ask the desk"}
        </button>
        {error && (
          <p role="alert" className="border-l-4 border-red-500 pl-3">
            {error}
          </p>
        )}
      </form>

      <div aria-live="polite" className="border-t border-line bg-raised p-6 sm:p-8 lg:border-l lg:border-t-0">
        {!result ? (
          <div className="flex h-full flex-col justify-center text-muted">
            <p className="max-w-sm">
              {busy
                ? "Reading your description. This can take a few seconds."
                : "You'll see what's likely wrong, whether it's safe to ride, and the service that fixes it with its price."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <p className={`border-l-4 pl-3 text-lg font-semibold ${RIDE_STATUS[result.rideStatus].className}`}>
              {RIDE_STATUS[result.rideStatus].label}
            </p>
            <p>{result.summary}</p>
            {result.causes.length > 0 && (
              <ul className="space-y-3">
                {result.causes.map((c) => (
                  <li key={c.cause}>
                    <span className="font-semibold">{c.cause}</span>
                    <span className="block text-muted">{c.check}</span>
                  </li>
                ))}
              </ul>
            )}
            {result.bookable && (
            <div className="border-t border-line pt-5">
              <div className="flex items-baseline justify-between gap-4">
                <p className="font-display text-xl">{result.service.name}</p>
                <p className="font-display text-xl">{formatGBP(result.service.pricePence)}</p>
              </div>
              <p className="mt-1 text-muted">
                {result.service.reason} About {result.service.minutes} minutes, parts extra.{" "}
                {result.service.pricePence < CALL_OUT_FREE_FROM_PENCE && CALL_OUT_NOTE}
              </p>
              <button type="button" onClick={() => book(result)} className="btn btn-primary mt-4">
                Book this visit
              </button>
              <p className="mt-3 text-sm text-muted">
                {result.source === "ai"
                  ? "Written by AI from your description. Your technician confirms the fault in person."
                  : "Matched from keywords in your description. Your technician confirms the fault in person."}
              </p>
            </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
