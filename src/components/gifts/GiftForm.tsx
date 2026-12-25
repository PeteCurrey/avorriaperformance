"use client";

import Link from "next/link";
import { useState } from "react";
import { buyGiftAction } from "@/app/(site)/gift-cards/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { formatGBP } from "@/data/services";

export function GiftForm({ options, least, most }: { options: Array<{ pence: number; name: string }>; least: number; most: number }) {
  const [amount, setAmount] = useState(String(options[1]?.pence ?? options[0].pence));
  const pick = (value: string, main: string, sub: string) => (
    <label key={value} className="rounded-card flex min-h-11 cursor-pointer items-center gap-4 border border-line bg-page p-4 has-checked:border-accent">
      <input type="radio" name="amount" value={value} checked={amount === value} onChange={() => setAmount(value)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" />
      <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4"><span>{sub}</span><span className="font-display text-xl">{main}</span></span>
    </label>
  );
  return (
    <ActionForm action={buyGiftAction} go className="grid gap-6">
      <fieldset>
        <legend className="font-display mb-4 text-2xl">How much?</legend>
        <div className="grid gap-2">
          {options.map((o) => pick(String(o.pence), formatGBP(o.pence), o.name))}
          {pick("own", "", "Another amount")}
        </div>
        {amount === "own" && <div className="mt-3 max-w-48"><label htmlFor="own" className="mono-label">Amount (£)</label><input id="own" name="own" required inputMode="decimal" placeholder="60" aria-describedby="own-help" className="field mt-2" /><p id="own-help" className="mt-1 text-sm text-muted">{formatGBP(least)} to {formatGBP(most)}</p></div>}
      </fieldset>
      <fieldset className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="sr-only">On the card</legend>
        <p className="font-display text-2xl sm:col-span-2">On the card <span className="font-sans text-base text-muted">(optional)</span></p>
        <div><label htmlFor="to" className="mono-label">To</label><input id="to" name="to" maxLength={60} className="field mt-2" /></div>
        <div><label htmlFor="from" className="mono-label">From</label><input id="from" name="from" maxLength={60} className="field mt-2" /></div>
        <div className="sm:col-span-2"><label htmlFor="message" className="mono-label">Message</label><textarea id="message" name="message" rows={3} maxLength={300} className="field mt-2" /></div>
      </fieldset>
      <fieldset className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="sr-only">Your details</legend>
        <p className="font-display text-2xl sm:col-span-2">Your details</p>
        <div><label htmlFor="name" className="mono-label">Name</label><input id="name" name="name" required minLength={2} maxLength={120} autoComplete="name" className="field mt-2" /></div>
        <div><label htmlFor="email" className="mono-label">Email</label><input id="email" name="email" type="email" required autoComplete="email" className="field mt-2" /></div>
        <p className="text-muted sm:col-span-2">We email the card to you, so you choose when they get it.</p>
      </fieldset>
      <label className="flex gap-3"><input type="checkbox" name="agreed" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" /><span>I agree to the <Link href="/terms#gift-cards" target="_blank" className="underline">gift card terms</Link>. It can be used for 24 months.</span></label>
      <div><SubmitButton>Pay by card</SubmitButton></div>
    </ActionForm>
  );
}
