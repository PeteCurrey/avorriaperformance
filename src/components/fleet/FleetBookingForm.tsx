"use client";

import { useEffect, useMemo, useState } from "react";
import { bookFleetAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Labelled } from "@/components/admin/Labelled";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { KEY_TERMS } from "@/data/terms";
import { calculateBookingQuote } from "@/lib/booking-calculator";
import type { NearbyDay } from "@/lib/control/street";
import { FLEET_SERVICES, MAX_VISIT_MINUTES } from "@/lib/fleet-limits";
import { dayProblem, niceDate } from "@/lib/dates";
import { ukPostcodeRegex } from "@/lib/validation";
import type { BicycleType } from "@/types/domain";

interface Bike { id: string; name: string; label: string; type: BicycleType; state: string; faults: string[]; dueService?: string }

const suits = (b: Bike) => FLEET_SERVICES.map((s) => getServiceBySlug(s)!).filter((s) => s?.eligibleBicycleTypes.includes(b.type));

export function FleetBookingForm({ bikes, availability, client }: {
  bikes: Bike[];
  availability: { firstDate: string; sundays: boolean; unavailable: string[] };
  client: { address: string; postcode: string; phone: string; place: string };
}) {
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(bikes.filter((b) => b.state !== "clear").map((b) => [b.id, suits(b).some((s) => s.slug === b.dueService) ? b.dueService! : "essential-check"])),
  );
  const [postcode, setPostcode] = useState(client.postcode);
  const [date, setDate] = useState("");
  const [nearby, setNearby] = useState<NearbyDay[]>([]);
  useEffect(() => {
    setNearby([]);
    if (!ukPostcodeRegex.test(postcode.trim())) return;
    let current = true;
    fetch(`/api/street?postcode=${encodeURIComponent(postcode.trim())}`).then((r) => (r.ok ? r.json() : { days: [] })).then((d) => current && setNearby(d.days), () => {});
    return () => { current = false; };
  }, [postcode]);

  const joining = nearby.some((d) => d.date === date);
  const chosen = Object.values(picked);
  const quote = useMemo(() => calculateBookingQuote(postcode, Object.values(picked).map((serviceSlug) => ({ serviceSlug, extraIds: [] })), { waiveVisitCharges: joining }), [picked, postcode, joining]);
  const tooLong = quote.estimatedDurationMinutes > MAX_VISIT_MINUTES;
  const problem = date ? dayProblem(date, availability) : null;
  const toggle = (id: string, on: boolean) => setPicked((p) => (on ? { ...p, [id]: "essential-check" } : Object.fromEntries(Object.entries(p).filter(([k]) => k !== id))));

  return (
    <ActionForm action={bookFleetAction} className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="grid content-start gap-6">
        <section className="rounded-card border border-line bg-raised p-5 sm:p-6">
          <h2 className="font-display mb-4 text-xl">The bikes</h2>
          <ul>
            {bikes.map((b) => (
              <li key={b.id} className="grid gap-3 border-t border-line py-4 sm:grid-cols-[1fr_16rem] sm:items-center">
                <label className="flex cursor-pointer gap-3">
                  <input type="checkbox" checked={b.id in picked} onChange={(e) => toggle(b.id, e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
                  <span>{b.label || b.name}<span className="block text-sm text-muted">{[b.label && b.name, b.faults.length > 0 && `Reported: ${b.faults.join(", ").toLowerCase()}`].filter(Boolean).join(". ")}</span></span>
                </label>
                {b.id in picked && (
                  <select name={`bike-${b.id}`} aria-label={`Service for ${b.label || b.name}`} value={picked[b.id]} onChange={(e) => setPicked((p) => ({ ...p, [b.id]: e.target.value }))} className="field">
                    {suits(b).map((s) => <option key={s.slug} value={s.slug}>{s.name}, {formatGBP(s.pricePence)}</option>)}
                  </select>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-muted">Not sure what a fault needs? An Essential Check finds it. We'll price the fix and ask before doing it.</p>
        </section>
        <section className="rounded-card border border-line bg-raised p-5 sm:p-6">
          <h2 className="font-display mb-4 text-xl">When and where</h2>
          {nearby.length > 0 && <div className="mb-5 flex flex-wrap items-center gap-2"><p className="mr-2">We're already near you, so no call-out or travel on:</p>{nearby.map((d) => <button key={d.date} type="button" aria-pressed={d.date === date} onClick={() => setDate(d.date)} className={`btn ${d.date === date ? "btn-primary" : "btn-outline"}`}>{niceDate(d.date)}</button>)}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Labelled id="date" label="Day"><input id="date" name="date" type="date" required min={availability.firstDate} value={date} onChange={(e) => setDate(e.target.value)} className="field" />{problem && <p role="alert" className="mt-2 border-l-4 border-red-600 pl-3">{problem}</p>}</Labelled>
            <Labelled id="window" label="Time"><select id="window" name="window" className="field"><option value="morning">Morning</option><option value="midday">Midday</option><option value="afternoon">Afternoon</option></select></Labelled>
            <div className="sm:col-span-2"><Labelled id="address" label="Address, and where to park"><input id="address" name="address" required minLength={4} maxLength={200} defaultValue={client.address} autoComplete="street-address" className="field" /></Labelled></div>
            <Labelled id="postcode" label="Postcode"><input id="postcode" name="postcode" required maxLength={8} value={postcode} onChange={(e) => setPostcode(e.target.value)} autoComplete="postal-code" className="field" /></Labelled>
            <Labelled id="place" label="Place"><select id="place" name="place" defaultValue={client.place} className="field"><option value="workplace">Work</option><option value="home">Home</option><option value="other">Somewhere else</option></select></Labelled>
            <Labelled id="phone" label="Phone on the day"><input id="phone" name="phone" type="tel" required minLength={7} maxLength={30} defaultValue={client.phone} autoComplete="tel" className="field" /></Labelled>
            <Labelled id="po" label="Your order number (optional)" hint="Shown on the invoice."><input id="po" name="po" maxLength={40} className="field" /></Labelled>
            <div className="sm:col-span-2"><Labelled id="notes" label="Anything we should know (optional)"><textarea id="notes" name="notes" rows={2} maxLength={800} className="field" /></Labelled></div>
          </div>
        </section>
      </div>
      <section className="rounded-card self-start border border-line bg-raised p-5 sm:p-6 xl:sticky xl:top-6">
        <h2 className="font-display mb-4 text-xl">{chosen.length === 1 ? "One bike" : `${chosen.length} bikes`}</h2>
        <dl className="space-y-2">
          {([["Labour", quote.subtotalPence], ["Call-out", quote.callOutPence], ["Travel", quote.travelFeePence]] as const).map(([k, v]) => v > 0 && <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd>{formatGBP(v)}</dd></div>)}
          <div className="flex justify-between border-t border-line pt-3 text-lg"><dt>Total before parts</dt><dd>{formatGBP(quote.totalPence)}</dd></div>
        </dl>
        <input type="hidden" name="shown" value={quote.totalPence} />
        {chosen.length > 0 && !quote.meetsMinimumBooking && <p role="alert" className="mt-4 border-l-4 border-red-600 pl-3">The smallest booking we take in {quote.areaName} is {formatGBP(quote.minimumShortfallPence)} more than this. Add a bike or pick a bigger service.</p>}
        {tooLong && <p role="alert" className="mt-4 border-l-4 border-red-600 pl-3">That's more than we can do in one day. Take some off and book them as a second visit.</p>}
        <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">{KEY_TERMS.map((t) => <div key={t.title}><dt>{t.title}</dt><dd className="text-muted">{t.body}</dd></div>)}</dl>
        <label className="mt-5 flex gap-3"><input type="checkbox" name="agree" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" /><span>I agree to the <a href="/terms" target="_blank" className="underline">booking terms</a>. If I'm not booking as a business, please start inside my 14 days to cancel.</span></label>
        <label className="mt-3 flex gap-3"><input type="checkbox" name="noReminders" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" /><span>Don't email me when these bikes are next due</span></label>
        <div className="mt-5"><SubmitButton>Send booking request</SubmitButton></div>
      </section>
    </ActionForm>
  );
}
