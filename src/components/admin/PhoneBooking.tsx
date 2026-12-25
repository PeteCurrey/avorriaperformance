"use client";

import { useState } from "react";
import { allExtras } from "@/data/add-ons";
import { Labelled } from "@/components/admin/Labelled";
import { formatGBP, getPublishedServices, getServiceBySlug, priceLabel } from "@/data/services";
import { calculateBookingQuote } from "@/lib/booking-calculator";
import { BIKE_LABEL } from "@/lib/chat/types";
import type { BicycleType } from "@/types/domain";

/** The fields for a booking taken by phone, with the price worked out as you type. */
export function PhoneBookingFields() {
  const [postcode, setPostcode] = useState("");
  const [type, setType] = useState<BicycleType>("road");
  const [slug, setSlug] = useState("essential-service");
  const [extras, setExtras] = useState<string[]>([]);
  const services = getPublishedServices().filter((s) => s.eligibleBicycleTypes.includes(type));
  const chosen = services.some((s) => s.slug === slug) ? slug : services[0].slug;
  const service = getServiceBySlug(chosen)!;
  const choices = allExtras(service, type);
  const quote = calculateBookingQuote(postcode, [{ serviceSlug: chosen, extraIds: extras }]);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled id="bicycleType" label="Type of bike">
          <select id="bicycleType" name="bicycleType" value={type} onChange={(e) => { setType(e.target.value as BicycleType); setExtras([]); }} className="field">
            {Object.entries(BIKE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Labelled>
        <Labelled id="makeAndModel" label="Make and model"><input id="makeAndModel" name="makeAndModel" required minLength={2} maxLength={120} className="field" /></Labelled>
        <Labelled id="serviceSlug" label="Service">
          <select id="serviceSlug" name="serviceSlug" value={chosen} onChange={(e) => { setSlug(e.target.value); setExtras([]); }} className="field">
            {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}, {priceLabel(s).toLowerCase()}</option>)}
          </select>
        </Labelled>
        <Labelled id="postcode" label="Postcode"><input id="postcode" name="postcode" required value={postcode} onChange={(e) => setPostcode(e.target.value)} className="field" /></Labelled>
      </div>
      {choices.length > 0 && (
        <fieldset className="mt-5">
          <legend className="mono-label mb-1">Extras</legend>
          <div className="max-h-72 overflow-y-auto">
            {choices.map((x) => (
              <label key={x.id} className="flex min-h-11 items-center gap-3 border-t border-line py-2">
                <input type="checkbox" name="extra" value={x.id} checked={extras.includes(x.id)} onChange={() => setExtras((v) => (v.includes(x.id) ? v.filter((e) => e !== x.id) : [...v, x.id]))} className="h-5 w-5 shrink-0 accent-[var(--accent)]" />
                <span className="flex-1">{x.name}</span><span>{formatGBP(x.pricePence)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p aria-live="polite" className="mt-5 border-t border-line pt-4 text-lg">
        {quote.areaName}: {formatGBP(quote.totalPence)} before parts
        <span className="block text-base text-muted">
          {formatGBP(quote.subtotalPence)} labour, {formatGBP(quote.callOutPence)} call-out, {formatGBP(quote.travelFeePence)} travel, about {quote.estimatedDurationMinutes} minutes
          {!quote.meetsMinimumBooking && `. That's ${formatGBP(quote.minimumShortfallPence)} under this area's smallest booking.`}
        </span>
      </p>
    </>
  );
}
