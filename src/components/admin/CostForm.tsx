"use client";

import { Camera } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { addCostAction, readReceiptAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { CostFields } from "@/components/admin/CostFields";
import { Labelled } from "@/components/admin/Labelled";
import { shrink } from "@/lib/shrink";

export function CostForm({ day, categories, methods, ai }: { day: string; categories: readonly string[]; methods: readonly string[]; ai: boolean }) {
  const [receipt, setReceipt] = useState("");
  const [note, setNote] = useState("");
  const [reading, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  function add(file: File | undefined) {
    if (!file) return;
    setNote("");
    start(async () => {
      try {
        const jpeg = await shrink(file);
        setReceipt(jpeg);
        if (!ai) return setNote("Photo attached. Fill in the details below.");
        const { guess, error } = await readReceiptAction(jpeg);
        if (!guess) return setNote(error ?? "Photo attached. Fill in the details below.");
        const values: Record<string, string> = { what: guess.what, supplier: guess.supplier, price: guess.total, vat: guess.vat, date: guess.date, category: guess.category };
        for (const [name, value] of Object.entries(values)) {
          const field = box.current?.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
          if (field && value) field.value = value;
        }
        setNote("Read from the photo. Check every detail before you add it.");
      } catch {
        setNote("That photo couldn't be used. Try another.");
      }
    });
  }

  return (
    <ActionForm
      action={async (before, form) => {
        const r = await addCostAction(before, form);
        if (r.ok) {
          setReceipt("");
          setNote("");
        }
        return r;
      }}
      reset
      className="grid gap-4"
    >
      <div>
        <label className={`btn btn-outline cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${reading ? "opacity-60" : ""}`}>
          <Camera className="h-5 w-5" aria-hidden="true" /> {reading ? "Reading it…" : receipt ? "Change the photo" : ai ? "Photo of the receipt fills this in" : "Attach a receipt photo"}
          <input type="file" accept="image/*" disabled={reading} onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} className="sr-only" />
        </label>
        <p aria-live="polite" className="mt-2 border-l-4 border-livery pl-3 empty:hidden">{note}</p>
      </div>
      <input type="hidden" name="receipt" value={receipt} />
      <div ref={box} className="grid gap-4 sm:grid-cols-2">
        <CostFields id="cost" categories={categories} methods={methods} />
        <Labelled id="cost-date" label="Date on the receipt"><input id="cost-date" name="date" type="date" required defaultValue={day} max={day} className="field" /></Labelled>
      </div>
      <div><SubmitButton>Add the cost</SubmitButton></div>
    </ActionForm>
  );
}
