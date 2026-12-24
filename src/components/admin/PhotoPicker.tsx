"use client";

import { Camera } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { addPhotoAction } from "@/app/admin/(desk)/actions";
import { PHOTO_LABELS } from "@/lib/control/labels";

const MAX_SIDE = 1400;
const MAX_CHARS = 700_000;

/** Shrinks it on the phone, so it sends on a weak signal. Redrawing also drops the location the camera saved. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  let side = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  for (let quality = 0.78; quality > 0.3; quality -= 0.12) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * side);
    canvas.height = Math.round(image.height * side);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length < MAX_CHARS) return url.split(",")[1];
    side *= 0.85;
  }
  throw new Error();
}

export function PhotoPicker({ reference }: { reference: string }) {
  const [label, setLabel] = useState<(typeof PHOTO_LABELS)[number]>("Before");
  const [error, setError] = useState<string | null>(null);
  const [sending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  function add(file: File | undefined) {
    if (!file) return;
    setError(null);
    start(async () => {
      try {
        const result = await addPhotoAction(reference, label, await shrink(file));
        if (result.error) setError(result.error);
      } catch {
        setError("That photo didn't send. Check your signal and try again.");
      }
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-36">
          <label htmlFor="photo-label" className="mono-label">Photo of</label>
          <select id="photo-label" value={label} onChange={(e) => setLabel(e.target.value as typeof label)} className="field mt-2">{PHOTO_LABELS.map((l) => <option key={l}>{l}</option>)}</select>
        </div>
        <label className={`btn btn-outline cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${sending ? "opacity-60" : ""}`}>
          <Camera className="h-5 w-5" aria-hidden="true" /> {sending ? "Sending…" : "Add a photo"}
          <input ref={input} type="file" accept="image/*" disabled={sending} onChange={(e) => add(e.target.files?.[0])} className="sr-only" />
        </label>
      </div>
      {error && <p role="alert" className="mt-3 border-l-4 border-red-600 pl-3">{error}</p>}
    </div>
  );
}
