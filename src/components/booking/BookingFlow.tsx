"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { CareOffer, ExtraRow, saving, StepUp, type CarePick } from "@/components/booking/AddOns";
import { HandoverFields } from "@/components/booking/HandoverFields";
import { TimePicker, useSlots } from "@/components/booking/TimePicker";
import { takeDeskNote } from "@/lib/desk-note";
import Link from "next/link";
import { Check, Plus, Trash2, AlertCircle } from "lucide-react";
import { addOnsFor, allExtras, carryExtras } from "@/data/add-ons";
import { CALL_OUT_FREE_FROM_PENCE, getPublishedServices, formatGBP, priceLabel } from "@/data/services";
import { SHELVES, type ShelfItem } from "@/data/van-shop";
import { CANCEL_SHORT, KEY_TERMS } from "@/data/terms";
import { calculateBookingQuote, chargeableExtras, lookupPostcodeArea } from "@/lib/booking-calculator";
import type { Availability } from "@/lib/control/settings";
import { dayProblem, niceDate, windowOf } from "@/lib/dates";
import type { NearbyDay } from "@/lib/control/street";
import { ukPostcodeRegex } from "@/lib/validation";
import { BicycleType, ServiceExtra } from "@/types/domain";

interface BikeDraft {
  id: string;
  bicycleType: BicycleType;
  makeAndModel: string;
  serviceSlug: string;
  extraIds: string[];
  /** Set while it's one of the client's saved bikes. */
  savedKey?: string;
}

/** What a signed-in client has saved, so they don't type it again. */
export interface BookingAccount {
  name: string;
  email: string;
  phone: string;
  address: string;
  postcode: string;
  place: "home" | "workplace" | "other";
  bikes: Array<{ key: string; name: string; type: BicycleType; label: string; savedId?: string }>;
}

interface BookingConfirmation {
  reference: string;
  areaName: string;
  zone: string;
  estimatedTotalPence: number;
  estimatedDurationMinutes: number;
  message: string;
  visitPath?: string;
  shelfPence?: number;
  confirmed?: boolean;
  /** Only sent when they asked to join the Care list. */
  onCareList?: boolean;
}

const BICYCLE_TYPE_OPTIONS: Array<{ value: BicycleType; label: string }> = [
  { value: "road", label: "Road" },
  { value: "gravel", label: "Gravel / Cyclocross" },
  { value: "mountain", label: "Mountain (MTB)" },
  { value: "e-bike", label: "E-Bike" },
  { value: "hybrid-commuter", label: "Hybrid / Commuter" },
  { value: "time-trial", label: "Time Trial / Triathlon" },
  { value: "cargo-utility", label: "Cargo / Utility" },
];

/** The form is much taller than the confirmation, so bring the confirmation into view when it appears. */
function showConfirmation(el: HTMLElement | null) {
  el?.scrollIntoView({ block: "start" });
}

export function BookingFlow({
  initialServiceSlug,
  initialPostcode = "",
  account = null,
  bikeKey,
  initialDate = "",
  shelf = [],
  initialShelfId,
}: {
  initialServiceSlug?: string;
  initialPostcode?: string;
  account?: BookingAccount | null;
  /** A saved bike to start with. */
  bikeKey?: string;
  /** From a Street Day link. */
  initialDate?: string;
  /** What's in the van shop today. The step is left out when it's empty. */
  shelf?: ShelfItem[];
  initialShelfId?: string;
}) {
  const services = useMemo(() => getPublishedServices(), []);
  const saved = account?.bikes.find((b) => b.key === bikeKey);
  const defaultSlug =
    services.find((s) => s.slug === initialServiceSlug)?.slug ?? (saved?.type === "e-bike" ? "e-bike" : "essential-service");

  const defaultTypes = services.find((s) => s.slug === defaultSlug)!.eligibleBicycleTypes;

  const [postcode, setPostcode] = useState(initialPostcode || account?.postcode || "");
  const [serviceLocation, setServiceLocation] = useState<"home" | "workplace" | "other">(account?.place ?? "home");
  const [addressLine, setAddressLine] = useState(account?.address ?? "");
  const [bikes, setBikes] = useState<BikeDraft[]>([
    {
      id: "bike-1",
      bicycleType: saved && defaultTypes.includes(saved.type) ? saved.type : defaultTypes.includes("road") ? "road" : defaultTypes[0],
      makeAndModel: saved?.name ?? "",
      serviceSlug: defaultSlug,
      extraIds: [],
      savedKey: saved?.key,
    },
  ]);
  const [shelfIds, setShelfIds] = useState<string[]>(shelf.some((s) => s.id === initialShelfId) ? [initialShelfId!] : []);
  const [soldOut, setSoldOut] = useState<string[]>([]);
  const shelfPence = shelf.filter((s) => shelfIds.includes(s.id)).reduce((n, s) => n + s.pence, 0);
  const [care, setCare] = useState<CarePick | null>(null);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [preferredDate, setPreferredDate] = useState(initialDate);
  const [preferredWindow, setPreferredWindow] = useState<"morning" | "midday" | "afternoon">(
    "morning",
  );
  const [preferredTime, setPreferredTime] = useState("");
  const [customerName, setCustomerName] = useState(account?.name ?? "");
  const [customerEmail, setCustomerEmail] = useState(account?.email ?? "");
  const [customerPhone, setCustomerPhone] = useState(account?.phone ?? "");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [requestedEarlyStart, setRequestedEarlyStart] = useState(false);
  const [acceptedAdditionalWorkPolicy, setAcceptedAdditionalWorkPolicy] = useState(false);

  const [noReminders, setNoReminders] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    const note = takeDeskNote();
    if (note) setAdditionalNotes(note);
  }, []);

  const postcodeLookup = useMemo(() => lookupPostcodeArea(postcode), [postcode]);
  const [nearby, setNearby] = useState<NearbyDay[]>([]);
  const [nearbyCheck, setNearbyCheck] = useState(0);
  useEffect(() => {
    setNearby([]);
    if (!ukPostcodeRegex.test(postcode.trim())) return;
    let current = true;
    fetch(`/api/street?postcode=${encodeURIComponent(postcode.trim())}`)
      .then((r) => (r.ok ? r.json() : { days: [] }))
      .then((d: { days: NearbyDay[] }) => current && setNearby(d.days), () => {});
    return () => {
      current = false;
    };
  }, [postcode, nearbyCheck]);
  const joining = nearby.some((d) => d.date === preferredDate);
  const quote = useMemo(
    () =>
      calculateBookingQuote(
        postcode,
        bikes.map((b) => ({ serviceSlug: b.serviceSlug, extraIds: b.extraIds })),
        { waiveVisitCharges: joining },
      ),
    [postcode, bikes, joining],
  );

  /** The whole visit again with one bike changed, so savings on call-out and travel are counted. */
  const quoteWith = (bikeId: string, serviceSlug: string, extraIds: string[]) =>
    calculateBookingQuote(postcode, bikes.map((b) => (b.id === bikeId ? { serviceSlug, extraIds } : b)), { waiveVisitCharges: joining });
  // Care covers services that aren't for e-bikes or cargo bikes.
  const careFits = bikes.some((b) => b.bicycleType !== "e-bike" && b.bicycleType !== "cargo-utility");
  const carePick = careFits ? care : null;

  const [availability, setAvailability] = useState<Availability | null>(null);
  useEffect(() => {
    // The server checks the day again, so the form still works if this can't load.
    fetch("/api/availability").then((r) => (r.ok ? r.json() : null)).then(setAvailability, () => {});
  }, []);
  const dateProblem = availability && preferredDate ? dayProblem(preferredDate, availability) : null;

  const [slotCheck, setSlotCheck] = useState(0);
  const { slots, loading: slotsLoading } = useSlots(preferredDate, quote.estimatedDurationMinutes, slotCheck);
  // Longer work or a different day can rule out the time already picked.
  // Kept while the diary is rechecked, say after adding an extra. The booking itself has the final say.
  const time = slots?.on && (slotsLoading || slots.times.includes(preferredTime)) ? preferredTime : "";

  function addBike() {
    if (bikes.length >= 6) return;
    setBikes((prev) => [
      ...prev,
      {
        id: `bike-${prev.length + 1}-${Date.now()}`,
        bicycleType: "road",
        makeAndModel: "",
        serviceSlug: "essential-service",
        extraIds: [],
      },
    ]);
  }

  function removeBike(id: string) {
    if (bikes.length <= 1) return;
    setBikes((prev) => prev.filter((b) => b.id !== id));
  }

  function updateBike(id: string, patch: Partial<BikeDraft>) {
    setBikes((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const next = { ...b, ...patch };
        const fits = (slug: string) =>
          services.find((s) => s.slug === slug)?.eligibleBicycleTypes.includes(next.bicycleType);
        if (!fits(next.serviceSlug)) {
          next.serviceSlug = ["essential-service", "e-bike"].find(fits) ?? "essential-check";
        }
        if (next.serviceSlug !== b.serviceSlug || next.bicycleType !== b.bicycleType) {
          next.extraIds = carryExtras(b.extraIds, services.find((s) => s.slug === next.serviceSlug)!, next.bicycleType).kept;
        }
        return next;
      }),
    );
  }

  function toggleExtra(bikeId: string, extraId: string) {
    setBikes((prev) =>
      prev.map((b) => {
        if (b.id !== bikeId) return b;
        const exists = b.extraIds.includes(extraId);
        const extras = allExtras(services.find((s) => s.slug === b.serviceSlug)!, b.bicycleType);
        const group = extras.find((e) => e.id === extraId)?.group;
        // Alternatives (one wheel or both) replace each other.
        const kept = b.extraIds.filter((id) => !group || extras.find((e) => e.id === id)?.group !== group);
        return {
          ...b,
          extraIds: exists
            ? b.extraIds.filter((x) => x !== extraId)
            : [...kept, extraId],
        };
      }),
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setErrorMessage(null);
    if (slots?.on && !time) {
      setErrorMessage(slotsLoading ? "We're still checking the diary. Try again in a moment." : "Pick an arrival time.");
      return;
    }
    setSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postcode,
          serviceLocation,
          addressLine,
          bikes: bikes.map(({ bicycleType, makeAndModel, serviceSlug, extraIds, savedKey }) => ({ bicycleType, makeAndModel, serviceSlug, extraIds, savedBikeId: account?.bikes.find((b) => b.key === savedKey)?.savedId })),
          additionalNotes,
          shelfIds: shelfIds.length ? shelfIds : undefined,
          preferredDate,
          preferredWindow: time ? windowOf(time) : preferredWindow,
          preferredTime: time || undefined,
          handover: form.get("handover") || undefined,
          handoverNote: form.get("handoverNote") || undefined,
          customerName,
          customerEmail,
          customerPhone,
          photoNames: [],
          acceptedTerms,
          requestedEarlyStart,
          acceptedAdditionalWorkPolicy,
          noReminders,
          nearbyPrice: joining || undefined,
          careInterest: carePick ?? undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data.shelfGone) {
          setSoldOut((all) => [...all, ...data.shelfGone]);
          setShelfIds((ids) => ids.filter((id) => !data.shelfGone.includes(id)));
        }
        if (data.nearbyGone) setNearbyCheck((n) => n + 1);
        if (data.timeGone) setSlotCheck((n) => n + 1);
        setErrorMessage(data.error || "Please check all required fields and try again.");
        setSubmitting(false);
        return;
      }

      setConfirmation(data as BookingConfirmation);
    } catch {
      setErrorMessage("We couldn't send that. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div ref={showConfirmation} className="rounded-card scroll-mt-28 border border-line bg-raised p-8 sm:p-12 max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center bg-accent-fill text-on-fill">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="mono-label text-accent">{confirmation.confirmed ? "Your visit is booked" : "We've got your request"}</span>
        </div>

        <h2 className="font-display text-3xl text-ink">
          Reference: <span className="font-mono">{confirmation.reference}</span>
        </h2>

        <p className="text-sm text-muted leading-relaxed">{confirmation.message}</p>
        <p className="text-sm text-muted leading-relaxed">
          {CANCEL_SHORT}{" "}
          <Link href="/terms#cancelling" className="underline hover:text-accent">How cancelling works</Link>
        </p>

        {confirmation.onCareList === true && <p className="text-sm text-muted">You're on the Care list too. We'll email you before it opens.</p>}
        {confirmation.onCareList === false && <p className="text-sm text-muted">Your visit is saved, but we couldn't add you to the Care list. <Link href="/memberships" className="underline hover:text-accent">Join it here</Link>.</p>}

        <div className="border-t border-b border-line py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="mono-label text-muted">Area</p>
            <p className="mt-1 text-ink">{confirmation.areaName}</p>
          </div>
          <div>
            <p className="mono-label text-muted">{confirmation.shelfPence ? "Total before fitted parts" : "Total before parts"}</p>
            <p className="mt-1 font-mono text-ink">
              {formatGBP(confirmation.estimatedTotalPence + (confirmation.shelfPence ?? 0))}
            </p>
          </div>
          <div>
            <p className="mono-label text-muted">Payment</p>
            <p className="mt-1 text-ink">Nothing taken yet</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          {confirmation.visitPath && <Link href={confirmation.visitPath} className="btn btn-primary">See your visit</Link>}
          <Link
            href="/services"
            className="border border-ink/40 px-6 py-3 mono-label text-ink hover:border-accent hover:text-accent transition-colors"
          >
            Back to services
          </Link>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="bg-accent-fill px-6 py-3 mono-label text-on-fill hover:bg-invert transition-colors"
          >
            Book another
          </button>
        </div>
      </div>
    );
  }

  if (availability?.paused) {
    return (
      <div className="rounded-card max-w-2xl border-l-4 border-livery bg-raised p-6 sm:p-8">
        <p className="font-display text-2xl">Online booking is paused</p>
        <p className="mt-2 text-lg text-muted">{availability.pausedMessage}</p>
        <Link href="/contact" className="btn btn-primary mt-6">Send us a message</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-8 space-y-10">
        {/* 1. LOCATION & POSTCODE */}
        <section className="rounded-card border border-line bg-raised p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="font-display text-xl text-ink">Where's the bike?</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="postcode" className="block mono-label text-ink mb-2">
                Postcode
              </label>
              <input
                id="postcode"
                name="postcode"
                autoComplete="postal-code"
                type="text"
                required
                placeholder="S10 3AB"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                className="field"
              />
            </div>

            <div>
              <label htmlFor="serviceLocation" className="block mono-label text-ink mb-2">
                Place
              </label>
              <select
                id="serviceLocation"
                name="serviceLocation"
                value={serviceLocation}
                onChange={(e) =>
                  setServiceLocation(e.target.value as "home" | "workplace" | "other")
                }
                className="field"
              >
                <option value="home">Home</option>
                <option value="workplace">Work</option>
                <option value="other">Somewhere else</option>
              </select>
            </div>
          </div>

          {postcode.trim().length >= 2 && (
            <div
              className={`rounded-card border px-4 py-3 ${
                postcodeLookup.matched
                  ? "border-line bg-page text-ink"
                  : "border-accent bg-accent-fill/10 text-ink"
              }`}
              role="status"
            >
              {postcodeLookup.message}
            </div>
          )}

          <div>
            <label htmlFor="addressLine" className="block mono-label text-ink mb-2">
              Address and where to park
            </label>
            <input
              id="addressLine"
              name="addressLine"
                autoComplete="street-address"
              type="text"
              required
              placeholder="House number and street"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="field"
            />
          </div>

          <HandoverFields />
        </section>

        {/* 2. BICYCLES & SERVICES */}
        <section className="rounded-card border border-line bg-raised p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="font-display text-xl text-ink">The bike</h2>
            <button
              type="button"
              onClick={addBike}
              className="inline-flex items-center gap-1.5 mono-label text-accent hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add a bike
            </button>
          </div>

          <div className="space-y-8">
            {bikes.map((bike, index) => {
              const selectedService = services.find((s) => s.slug === bike.serviceSlug);
              const addOns = selectedService ? addOnsFor(selectedService, bike.bicycleType) : [];
              const row = (extra: ServiceExtra, plus: boolean) => {
                const checked = bike.extraIds.includes(extra.id);
                const note = checked || bike.extraIds.some((id) => extra.group && [...(selectedService?.optionalExtras ?? []), ...addOns].find((x) => x.id === id)?.group === extra.group) ? "" : saving(quote, quoteWith(bike.id, bike.serviceSlug, [...bike.extraIds, extra.id]));
                return <ExtraRow key={extra.id} extra={extra} checked={checked} onToggle={() => toggleExtra(bike.id, extra.id)} plus={plus} note={note} />;
              };
              return (
                <div
                  key={bike.id}
                  className="rounded-card border border-line bg-page p-6 space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-ink">Bike {index + 1}</span>
                    {bikes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBike(bike.id)}
                        className="inline-flex items-center gap-1 mono-label text-muted hover:text-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>

                  {account && account.bikes.length > 0 && (
                    <div>
                      <label htmlFor={`${bike.id}-saved`} className="block mono-label mb-2">Use a saved bike</label>
                      <select
                        id={`${bike.id}-saved`}
                        value={bike.savedKey ?? ""}
                        onChange={(e) => {
                          const pick = account.bikes.find((b) => b.key === e.target.value);
                          updateBike(bike.id, pick ? { makeAndModel: pick.name, bicycleType: pick.type, savedKey: pick.key } : { makeAndModel: "", savedKey: undefined });
                        }}
                        className="field"
                      >
                        <option value="">Another bike</option>
                        {account.bikes.map((b) => <option key={b.key} value={b.key}>{b.name}{b.label && ` (${b.label})`}</option>)}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor={`${bike.id}-type`} className="block mono-label mb-2">Type</label>
                      <select
                        id={`${bike.id}-type`}
                        value={bike.bicycleType}
                        onChange={(e) =>
                          updateBike(bike.id, { bicycleType: e.target.value as BicycleType })
                        }
                        className="field"
                      >
                        {BICYCLE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`${bike.id}-model`} className="block mono-label mb-2">Make and model</label>
                      <input
                        id={`${bike.id}-model`}
                        type="text"
                        required
                        placeholder="Specialized Tarmac SL7"
                        value={bike.makeAndModel}
                        onChange={(e) => updateBike(bike.id, { makeAndModel: e.target.value, savedKey: undefined })}
                        className="field"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`${bike.id}-service`} className="block mono-label mb-2">Service</label>
                      <select
                        id={`${bike.id}-service`}
                      value={bike.serviceSlug}
                      onChange={(e) => updateBike(bike.id, { serviceSlug: e.target.value })}
                      className="field"
                    >
                      {services.filter((s) => s.eligibleBicycleTypes.includes(bike.bicycleType)).map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name} – {priceLabel(s)}
                          {s.estimatedDurationMinutes > 0 ? ` (${s.estimatedDurationMinutes} min)` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <StepUp slug={bike.serviceSlug} type={bike.bicycleType} extraIds={bike.extraIds} now={quote} quoteWith={(slug, ids) => quoteWith(bike.id, slug, ids)} onSwitch={(serviceSlug) => updateBike(bike.id, { serviceSlug })} />

                  {selectedService && selectedService.optionalExtras.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="mono-label text-muted">{selectedService.pricePence === 0 ? "Pick your jobs" : "Extras"}</p>
                      <div className="space-y-2">
                        {selectedService.optionalExtras.map((extra, i, all) => {
                          return (
                            <Fragment key={extra.id}>
                            {extra.section && extra.section !== all[i - 1]?.section && (
                              <p className="pt-3 text-ink">{extra.section}</p>
                            )}
                            {row(extra, selectedService.pricePence > 0)}
                            </Fragment>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {addOns.length > 0 && (
                    <fieldset className="border-t border-line pt-5">
                      <legend className="sr-only">Add to this visit</legend>
                      <p className="font-display text-lg" aria-hidden="true">Add to this visit</p>
                      <p className="mb-3 text-sm text-muted">Optional. Other work we can do while we're there.</p>
                      <div className="space-y-2">{addOns.map((a) => row(a, true))}</div>
                    </fieldset>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label htmlFor="additionalNotes" className="block mono-label text-ink mb-2">
              Anything we should know?
            </label>
            <textarea
              id="additionalNotes"
              rows={3}
              placeholder="Noises, faults, or parts you've already bought"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="field"
            />
          </div>
        </section>

        {shelf.length > 0 && (
          <section className="rounded-card border border-line bg-raised p-7 sm:p-8">
            <h2 className="font-display text-xl text-ink">Anything from the van shop?</h2>
            <p className="mt-2 text-muted">Optional. We'll put it aside for you, and you only pay if you still want it on the day.</p>
            {SHELVES.map((group) => {
              const items = shelf.filter((s) => s.shelf === group.id && !soldOut.includes(s.id));
              return items.length > 0 && (
                <fieldset key={group.id} className="mt-6">
                  <legend className="mb-2">{group.name}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((s) => (
                      <label key={s.id} className="rounded-card flex cursor-pointer items-start gap-3 border border-line bg-page p-3 text-sm">
                        <input
                          type="checkbox"
                          checked={shelfIds.includes(s.id)}
                          onChange={() => setShelfIds((ids) => (ids.includes(s.id) ? ids.filter((x) => x !== s.id) : [...ids, s.id]))}
                          className="mt-1 accent-accent"
                        />
                        <span className="flex-1">
                          {s.name}
                          {s.about && <span className="block text-xs text-muted">{s.about}</span>}
                        </span>
                        <span className="font-mono text-xs">{formatGBP(s.pence)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </section>
        )}

        {careFits && <CareOffer value={care} onChange={setCare} />}

        {/* 3. PREFERRED APPOINTMENT & CUSTOMER DETAILS */}
        <section className="rounded-card border border-line bg-raised p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="font-display text-xl text-ink">
              When suits you?
            </h2>
          </div>

          <p className="text-xs text-muted">
            {slots?.on ? "These are the real gaps in our diary for the work you've picked. We'll confirm it by email or phone." : "Pick a day and a rough time. We'll confirm it by email or phone."}
          </p>

          {nearby.length > 0 && (
            <div className="rounded-card border-l-4 border-livery bg-page p-5" role="status">
              <h3 className="font-display text-lg">We're already near you</h3>
              <p className="mt-1 text-muted">Pick {nearby.length > 1 ? "one of these days" : "this day"} and there's no call-out or travel charge.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {nearby.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    aria-pressed={d.date === preferredDate}
                    onClick={() => {
                      setPreferredDate(d.date);
                      setPreferredTime("");
                      setPreferredWindow(d.window);
                    }}
                    className={`btn ${d.date === preferredDate ? "btn-primary" : "btn-outline"}`}
                  >
                    {niceDate(d.date)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {slots?.on && slots.soonest.length > 0 && (
            <div>
              <p className="mono-label text-ink">Soonest</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {slots.soonest.map((s) => (
                  <button
                    key={s.date}
                    type="button"
                    aria-pressed={s.date === preferredDate && s.time === time}
                    onClick={() => {
                      setPreferredDate(s.date);
                      setPreferredTime(s.time);
                    }}
                    className="rounded-card min-h-11 border border-line bg-page px-4 transition-colors hover:border-accent aria-pressed:border-accent"
                  >
                    {niceDate(s.date, { weekday: "short", day: "numeric", month: "short" })}, {s.time}
                  </button>
                ))}
              </div>
            </div>
          )}

          {slots?.tooLong && <p role="status" className="border-l-4 border-livery pl-3">That's more than a day's work. Pick a part of the day to start and we'll plan the rest with you.</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="preferredDate" className="block mono-label text-ink mb-2">
                Day
              </label>
              <input
                id="preferredDate"
                name="preferredDate"
                type="date"
                min={availability?.firstDate}
                required
                value={preferredDate}
                onChange={(e) => {
                  setPreferredDate(e.target.value);
                  setPreferredTime("");
                }}
                aria-describedby={dateProblem ? "date-problem" : undefined}
                className="field"
              />
              {dateProblem && <p id="date-problem" role="alert" className="mt-2 border-l-4 border-red-600 pl-3 text-sm">{dateProblem}</p>}
            </div>

            {!slots?.on && <div>
              <label htmlFor="preferredWindow" className="block mono-label text-ink mb-2">
                Time
              </label>
              <select
                id="preferredWindow"
                name="preferredWindow"
                value={preferredWindow}
                onChange={(e) =>
                  setPreferredWindow(e.target.value as "morning" | "midday" | "afternoon")
                }
                className="field"
              >
                <option value="morning">Morning (08:30 – 11:30)</option>
                <option value="midday">Midday (11:30 – 14:30)</option>
                <option value="afternoon">Afternoon (14:30 – 17:30)</option>
              </select>
            </div>}
          </div>

          {slots?.on && <TimePicker id="preferredTime" date={preferredDate} slots={slots} loading={slotsLoading} value={time} onChange={setPreferredTime} blocked={Boolean(dateProblem)} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label htmlFor="customerName" className="block mono-label text-ink mb-2">
                Name
              </label>
              <input
                id="customerName"
                name="customerName"
                autoComplete="name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="customerEmail" className="block mono-label text-ink mb-2">
                Email
              </label>
              <input
                id="customerEmail"
                name="customerEmail"
                autoComplete="email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="customerPhone" className="block mono-label text-ink mb-2">
                Phone
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                autoComplete="tel"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="field"
              />
            </div>
          </div>

          <div className="border-t border-line pt-5">
            <h3 className="font-display text-lg">Before you book</h3>
            <dl className="mt-3 space-y-3">
              {KEY_TERMS.map((t) => (
                <div key={t.title}>
                  <dt className="text-ink">{t.title}</dt>
                  <dd className="text-muted">{t.body}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-3 pt-4 border-t border-line">
            <label className="flex items-start gap-3 text-ink cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedAdditionalWorkPolicy}
                onChange={(e) => setAcceptedAdditionalWorkPolicy(e.target.checked)}
                className="mt-0.5 accent-accent"
              />
              <span>
                I understand the price is for labour. You'll ask me before fitting any parts or doing extra work.
              </span>
            </label>

            <label className="flex items-start gap-3 text-ink cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-accent"
              />
              <span>
                I accept the{" "}
                <Link href="/terms" target="_blank" className="underline hover:text-accent">
                  booking terms
                </Link>{" "}
                (opens in a new tab).
              </span>
            </label>

            <label className="flex items-start gap-3 text-ink cursor-pointer">
              <input
                type="checkbox"
                required
                checked={requestedEarlyStart}
                onChange={(e) => setRequestedEarlyStart(e.target.checked)}
                className="mt-0.5 accent-accent"
              />
              <span>
                If my visit is within 14 days of you confirming it, please start then. I understand I'll pay for
                work done if I cancel partway, and can't cancel once it's finished.
              </span>
            </label>

            <label className="flex items-start gap-3 border-t border-line pt-4 text-ink cursor-pointer">
              <input type="checkbox" checked={noReminders} onChange={(e) => setNoReminders(e.target.checked)} className="mt-0.5 accent-accent" />
              <span>Don't email me when my bike is next due. You can also stop these from any reminder.</span>
            </label>
          </div>
        </section>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-card border border-accent bg-accent-fill/15 p-4 text-sm text-ink flex items-start gap-3"
          >
            <AlertCircle className="h-4 w-4 text-accent mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* STICKY QUOTE SUMMARY */}
      <aside className="lg:col-span-4">
        <div className="rounded-card sticky top-24 border border-line bg-raised p-7 space-y-6">
          <div className="border-b border-line pb-4">
            <p className="mono-label text-accent">Your quote</p>
            
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Area</span>
              <span className="font-mono text-ink">{postcode.trim() ? quote.areaName : "Enter postcode"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Bikes</span>
              <span className="font-mono text-ink">{bikes.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Time</span>
              <span className="font-mono text-ink">About {quote.estimatedDurationMinutes} min</span>
            </div>
            {bikes.some((b) => b.extraIds.length > 0) && (
              <ul className="space-y-2 border-t border-line pt-3">
                {bikes.map((b, i) => {
                  const s = services.find((x) => x.slug === b.serviceSlug)!;
                  return (
                    <Fragment key={b.id}>
                      {s.pricePence > 0 && <li className="flex justify-between gap-3"><span>{bikes.length > 1 && `Bike ${i + 1}: `}{s.name}</span><span className="font-mono">{formatGBP(s.pricePence)}</span></li>}
                      {chargeableExtras(s, b.extraIds).map((x) => (
                        <li key={x.id} className="flex justify-between gap-3 text-muted">
                          <span>{x.name} <button type="button" onClick={() => toggleExtra(b.id, x.id)} aria-label={`Remove ${x.name}`} className="ml-1 underline underline-offset-2 hover:text-ink">Remove</button></span>
                          <span className="font-mono">+{formatGBP(x.pricePence)}</span>
                        </li>
                      ))}
                    </Fragment>
                  );
                })}
              </ul>
            )}
            <div className="flex justify-between border-t border-line pt-3">
              <span className="text-muted">Labour</span>
              <span className="font-mono text-ink">{formatGBP(quote.subtotalPence)}</span>
            </div>
            {quote.callOutPence > 0 && (
              <div>
                <div className="flex justify-between">
                  <span className="text-muted">Call-out</span>
                  <span className="font-mono text-ink">{formatGBP(quote.callOutPence)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Free once labour reaches {formatGBP(CALL_OUT_FREE_FROM_PENCE)}. One charge per visit, however many bikes.
                </p>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">Travel</span>
              <span className="font-mono text-ink">
                {quote.travelFeePence === 0 ? "£0" : formatGBP(quote.travelFeePence)}
              </span>
            </div>
            {shelfPence > 0 && (
              <div className="flex justify-between">
                <span className="text-muted">Van shop</span>
                <span className="font-mono text-ink">{formatGBP(shelfPence)}</span>
              </div>
            )}
            {joining && <p className="text-accent">No call-out or travel, because we're already nearby that day.</p>}
            {quote.travelWaivedReason && (
              <p className="text-xs text-accent">{quote.travelWaivedReason}</p>
            )}
          </div>

          {!quote.meetsMinimumBooking && (
            <div className="rounded-card border border-accent bg-accent-fill/10 p-3 text-xs text-ink">
              The smallest booking we take in {quote.areaName} is {formatGBP(quote.minimumShortfallPence)} more than this. Add an extra or pick a bigger service.
            </div>
          )}

          <div className="border-t border-line pt-4 flex items-baseline justify-between">
            <span className="mono-label text-ink">{shelfPence > 0 ? "Total before fitted parts" : "Total before parts"}</span>
            <span className="font-display text-3xl text-ink">
              {formatGBP(quote.totalPence + shelfPence)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || !quote.meetsMinimumBooking}
            className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Sending…" : "Request this visit"}
          </button>

          <p className="text-sm text-muted">
            Nothing to pay until the work is done. We'll confirm the day and time with you first. Our work is guaranteed for 30 days.
          </p>
          <p className="text-sm text-muted">{CANCEL_SHORT}</p>
        </div>
      </aside>
    </form>
  );
}
