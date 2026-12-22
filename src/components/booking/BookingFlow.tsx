"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Plus, Trash2, AlertCircle } from "lucide-react";
import { getPublishedServices, formatGBP } from "@/data/services";
import { calculateBookingQuote, lookupPostcodeArea } from "@/lib/booking-calculator";
import { BicycleType } from "@/types/domain";
import { VerifiedEntitlementSummary } from "@/lib/entitlements";

interface BikeDraft {
  id: string;
  bicycleType: BicycleType;
  makeAndModel: string;
  serviceSlug: string;
  extraIds: string[];
  registeredBikeId?: string;
}

interface BookingConfirmation {
  reference: string;
  areaName: string;
  zone: string;
  estimatedTotalPence: number;
  estimatedDurationMinutes: number;
  message: string;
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

export function BookingFlow({
  initialServiceSlug,
  registeredBikes = [],
  entitlementSummary = null,
}: {
  initialServiceSlug?: string;
  registeredBikes?: Array<{
    passportId: string;
    make: string;
    model: string;
    bicycleType: string;
  }>;
  entitlementSummary?: VerifiedEntitlementSummary | null;
}) {
  const services = useMemo(() => getPublishedServices(), []);
  const defaultSlug =
    services.find((s) => s.slug === initialServiceSlug)?.slug ?? "essential-service";

  const [postcode, setPostcode] = useState("");
  const [serviceLocation, setServiceLocation] = useState<"home" | "workplace" | "other">("home");
  const [addressLine, setAddressLine] = useState("");
  const [bikes, setBikes] = useState<BikeDraft[]>([
    {
      id: "bike-1",
      bicycleType: "road",
      makeAndModel: "",
      serviceSlug: defaultSlug,
      extraIds: [],
    },
  ]);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredWindow, setPreferredWindow] = useState<"morning" | "midday" | "afternoon">(
    "morning",
  );
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedAdditionalWorkPolicy, setAcceptedAdditionalWorkPolicy] = useState(false);
  const [useEntitlementId, setUseEntitlementId] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  const postcodeLookup = useMemo(() => lookupPostcodeArea(postcode), [postcode]);
  const quote = useMemo(
    () =>
      calculateBookingQuote(
        postcode,
        bikes.map((b) => ({ serviceSlug: b.serviceSlug, extraIds: b.extraIds })),
      ),
    [postcode, bikes],
  );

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
        if (patch.serviceSlug && patch.serviceSlug !== b.serviceSlug) {
          next.extraIds = [];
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
        return {
          ...b,
          extraIds: exists
            ? b.extraIds.filter((x) => x !== extraId)
            : [...b.extraIds, extraId],
        };
      }),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postcode,
          serviceLocation,
          addressLine,
          bikes: bikes.map(({ bicycleType, makeAndModel, serviceSlug, extraIds, registeredBikeId }) => ({
            bicycleType,
            makeAndModel,
            serviceSlug,
            extraIds,
            registeredBikeId,
          })),
          additionalNotes,
          preferredDate,
          preferredWindow,
          customerName,
          customerEmail,
          customerPhone,
          photoNames,
          acceptedTerms,
          acceptedAdditionalWorkPolicy,
          useEntitlementId: useEntitlementId || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || "Please check all required fields and try again.");
        setSubmitting(false);
        return;
      }

      setConfirmation(data as BookingConfirmation);
    } catch {
      setErrorMessage("Network error submitting your booking request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="border border-[#3A3E40] bg-[#292C2D] p-8 sm:p-12 max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center bg-[#89917A] text-[#161819]">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="mono-label text-[#89917A]">Appointment Request Logged</span>
        </div>

        <h2 className="text-3xl font-light text-[#F4F4F0]">
          Reference: <span className="font-mono">{confirmation.reference}</span>
        </h2>

        <p className="text-sm text-[#A7AAA5] leading-relaxed">{confirmation.message}</p>

        <div className="border-t border-b border-[#3A3E40] py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="mono-label text-[#A7AAA5]">Coverage Area</p>
            <p className="mt-1 text-[#F4F4F0]">{confirmation.areaName}</p>
          </div>
          <div>
            <p className="mono-label text-[#A7AAA5]">Estimated Labour &amp; Travel</p>
            <p className="mt-1 font-mono text-[#F4F4F0]">
              {formatGBP(confirmation.estimatedTotalPence)}
            </p>
          </div>
          <div>
            <p className="mono-label text-[#A7AAA5]">Payment Status</p>
            <p className="mt-1 text-[#F4F4F0]">Not charged (pre-launch)</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <Link
            href="/services"
            className="border border-[#F4F4F0]/40 px-6 py-3 mono-label text-[#F4F4F0] hover:border-[#89917A] hover:text-[#89917A] transition-colors"
          >
            Back to Services
          </Link>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10" noValidate>
      <div className="lg:col-span-8 space-y-10">
        {/* 1. LOCATION & POSTCODE */}
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#3A3E40] pb-4">
            <h2 className="text-xl font-light text-[#F4F4F0]">1. Postcode &amp; Service Location</h2>
            <span className="mono-label text-[#A7AAA5]">Coverage Check</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="postcode" className="block mono-label text-[#F4F4F0] mb-2">
                Postcode *
              </label>
              <input
                id="postcode"
                name="postcode"
                type="text"
                required
                placeholder="e.g. S10 3AB"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0] focus:border-[#F4F4F0]/40 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="serviceLocation" className="block mono-label text-[#F4F4F0] mb-2">
                Location Type *
              </label>
              <select
                id="serviceLocation"
                name="serviceLocation"
                value={serviceLocation}
                onChange={(e) =>
                  setServiceLocation(e.target.value as "home" | "workplace" | "other")
                }
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0] focus:border-[#F4F4F0]/40 focus:outline-none"
              >
                <option value="home">Home Driveway / Residence</option>
                <option value="workplace">Workplace Car Park</option>
                <option value="other">Other Agreed Location</option>
              </select>
            </div>
          </div>

          {postcode.trim().length >= 2 && (
            <div
              className={`border px-4 py-3 text-xs ${
                postcodeLookup.matched
                  ? "border-[#3A3E40] bg-[#202324] text-[#F4F4F0]"
                  : "border-[#89917A] bg-[#89917A]/10 text-[#F4F4F0]"
              }`}
              role="status"
            >
              {postcodeLookup.message}
            </div>
          )}

          <div>
            <label htmlFor="addressLine" className="block mono-label text-[#F4F4F0] mb-2">
              Street Address &amp; Access Notes *
            </label>
            <input
              id="addressLine"
              name="addressLine"
              type="text"
              required
              placeholder="House number, street, or workplace building name"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0] focus:border-[#F4F4F0]/40 focus:outline-none"
            />
          </div>
        </section>

        {/* 2. BICYCLES & SERVICES */}
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#3A3E40] pb-4">
            <h2 className="text-xl font-light text-[#F4F4F0]">2. Bicycles &amp; Requested Service</h2>
            <button
              type="button"
              onClick={addBike}
              className="inline-flex items-center gap-1.5 mono-label text-[#89917A] hover:text-[#F4F4F0]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Another Bike
            </button>
          </div>

          <div className="space-y-8">
            {bikes.map((bike, index) => {
              const selectedService = services.find((s) => s.slug === bike.serviceSlug);
              return (
                <div
                  key={bike.id}
                  className="border border-[#3A3E40] bg-[#202324] p-6 space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="mono-label text-[#F4F4F0]">Bicycle #{index + 1}</span>
                    {bikes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBike(bike.id)}
                        className="inline-flex items-center gap-1 mono-label text-[#A7AAA5] hover:text-[#89917A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                      </button>
                    )}
                  </div>

                  {registeredBikes.length > 0 && (
                    <div>
                      <label className="block mono-label text-[#89917A] mb-2">
                        Link Registered Bike Passport (Optional)
                      </label>
                      <select
                        value={bike.registeredBikeId ?? ""}
                        onChange={(e) => {
                          const selected = registeredBikes.find(
                            (rb) => rb.passportId === e.target.value,
                          );
                          if (selected) {
                            updateBike(bike.id, {
                              registeredBikeId: selected.passportId,
                              makeAndModel: `${selected.make} ${selected.model}`,
                              bicycleType: selected.bicycleType as BicycleType,
                            });
                          } else {
                            updateBike(bike.id, { registeredBikeId: undefined });
                          }
                        }}
                        className="w-full border border-[#3A3E40] bg-[#292C2D] px-4 py-2.5 text-sm text-[#F4F4F0]"
                      >
                        <option value="">Enter bicycle manually</option>
                        {registeredBikes.map((rb) => (
                          <option key={rb.passportId} value={rb.passportId}>
                            {rb.passportId} — {rb.make} {rb.model}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block mono-label text-[#A7AAA5] mb-2">
                        Bicycle Type *
                      </label>
                      <select
                        value={bike.bicycleType}
                        onChange={(e) =>
                          updateBike(bike.id, { bicycleType: e.target.value as BicycleType })
                        }
                        className="w-full border border-[#3A3E40] bg-[#292C2D] px-4 py-3 text-sm text-[#F4F4F0]"
                      >
                        {BICYCLE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block mono-label text-[#A7AAA5] mb-2">
                        Make &amp; Model *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Specialized Tarmac SL7"
                        value={bike.makeAndModel}
                        onChange={(e) => updateBike(bike.id, { makeAndModel: e.target.value })}
                        className="w-full border border-[#3A3E40] bg-[#292C2D] px-4 py-3 text-sm text-[#F4F4F0]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block mono-label text-[#A7AAA5] mb-2">
                      Requested Service *
                    </label>
                    <select
                      value={bike.serviceSlug}
                      onChange={(e) => updateBike(bike.id, { serviceSlug: e.target.value })}
                      className="w-full border border-[#3A3E40] bg-[#292C2D] px-4 py-3 text-sm text-[#F4F4F0]"
                    >
                      {services.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name} — {s.priceType === "from" ? "From " : ""}
                          {formatGBP(s.pricePence)} (~{s.estimatedDurationMinutes}m)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedService && selectedService.optionalExtras.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <p className="mono-label text-[#A7AAA5]">Optional Extras</p>
                      <div className="space-y-2">
                        {selectedService.optionalExtras.map((extra) => {
                          const checked = bike.extraIds.includes(extra.id);
                          return (
                            <label
                              key={extra.id}
                              className="flex items-start gap-3 border border-[#3A3E40] bg-[#292C2D] p-3 text-sm cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleExtra(bike.id, extra.id)}
                                className="mt-1 accent-[#89917A]"
                              />
                              <span className="flex-1">
                                <span className="text-[#F4F4F0]">{extra.name}</span>
                                <span className="block text-xs text-[#A7AAA5]">
                                  {extra.description}
                                </span>
                              </span>
                              <span className="font-mono text-xs text-[#F4F4F0]">
                                {extra.pricePence > 0 ? `+${formatGBP(extra.pricePence)}` : "Note"}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label htmlFor="additionalNotes" className="block mono-label text-[#F4F4F0] mb-2">
              Additional Issues, Symptoms or Component Notes
            </label>
            <textarea
              id="additionalNotes"
              rows={3}
              placeholder="Describe creaks, shifting issues, brake rub, electronic groupset model, or parts you'd like us to inspect..."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
            />
          </div>

          <div>
            <label htmlFor="photos" className="block mono-label text-[#F4F4F0] mb-2">
              Optional Photographs (Reference filenames attached for dispatch)
            </label>
            <input
              id="photos"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []).slice(0, 5);
                setPhotoNames(files.map((f) => f.name));
              }}
              className="block w-full text-xs text-[#A7AAA5] file:mr-4 file:border file:border-[#F4F4F0]/40 file:bg-[#292C2D] file:px-4 file:py-2 file:mono-label file:text-[#F4F4F0]"
            />
          </div>
        </section>

        {/* 3. PREFERRED APPOINTMENT & CUSTOMER DETAILS */}
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#3A3E40] pb-4">
            <h2 className="text-xl font-light text-[#F4F4F0]">
              3. Preferred Appointment &amp; Contact Details
            </h2>
            <span className="mono-label text-[#A7AAA5]">Dispatch Review</span>
          </div>

          <p className="text-xs text-[#A7AAA5]">
            We operate a genuine appointment-request workflow so dispatch can match technician
            capability and route efficiency. Your slot is confirmed by email or phone.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="preferredDate" className="block mono-label text-[#F4F4F0] mb-2">
                Preferred Date *
              </label>
              <input
                id="preferredDate"
                name="preferredDate"
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>

            <div>
              <label htmlFor="preferredWindow" className="block mono-label text-[#F4F4F0] mb-2">
                Preferred Arrival Window *
              </label>
              <select
                id="preferredWindow"
                name="preferredWindow"
                value={preferredWindow}
                onChange={(e) =>
                  setPreferredWindow(e.target.value as "morning" | "midday" | "afternoon")
                }
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              >
                <option value="morning">Morning (08:30 – 11:30)</option>
                <option value="midday">Midday (11:30 – 14:30)</option>
                <option value="afternoon">Afternoon (14:30 – 17:30)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <label htmlFor="customerName" className="block mono-label text-[#F4F4F0] mb-2">
                Full Name *
              </label>
              <input
                id="customerName"
                name="customerName"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
            <div>
              <label htmlFor="customerEmail" className="block mono-label text-[#F4F4F0] mb-2">
                Email Address *
              </label>
              <input
                id="customerEmail"
                name="customerEmail"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
            <div>
              <label htmlFor="customerPhone" className="block mono-label text-[#F4F4F0] mb-2">
                Telephone *
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#3A3E40]">
            <label className="flex items-start gap-3 text-xs text-[#F4F4F0] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedAdditionalWorkPolicy}
                onChange={(e) => setAcceptedAdditionalWorkPolicy(e.target.checked)}
                className="mt-0.5 accent-[#89917A]"
              />
              <span>
                I understand listed prices cover technician labour and inspection only; replacement
                parts and additional work require my prior approval.
              </span>
            </label>

            <label className="flex items-start gap-3 text-xs text-[#F4F4F0] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-[#89917A]"
              />
              <span>
                I accept the{" "}
                <Link href="/terms" className="underline hover:text-[#89917A]">
                  Avorria Booking, Cancellation &amp; Safety Terms
                </Link>
                .
              </span>
            </label>
          </div>
        </section>

        {errorMessage && (
          <div
            role="alert"
            className="border border-[#89917A] bg-[#89917A]/15 p-4 text-sm text-[#F4F4F0] flex items-start gap-3"
          >
            <AlertCircle className="h-4 w-4 text-[#89917A] mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* STICKY QUOTE SUMMARY */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 border border-[#3A3E40] bg-[#292C2D] p-7 space-y-6">
          <div className="border-b border-[#3A3E40] pb-4">
            <p className="mono-label text-[#89917A]">Indicative Quotation</p>
            <h3 className="text-2xl font-light text-[#F4F4F0] mt-1">Booking Summary</h3>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#A7AAA5]">Coverage Zone</span>
              <span className="font-mono text-[#F4F4F0]">{quote.areaName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A7AAA5]">Bikes</span>
              <span className="font-mono text-[#F4F4F0]">{bikes.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A7AAA5]">Est. Workshop Time</span>
              <span className="font-mono text-[#F4F4F0]">~{quote.estimatedDurationMinutes} mins</span>
            </div>
            <div className="flex justify-between border-t border-[#3A3E40] pt-3">
              <span className="text-[#A7AAA5]">Service Labour Subtotal</span>
              <span className="font-mono text-[#F4F4F0]">{formatGBP(quote.subtotalPence)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#A7AAA5]">Zone Travel Fee</span>
              <span className="font-mono text-[#F4F4F0]">
                {quote.travelFeePence === 0 ? "£0" : formatGBP(quote.travelFeePence)}
              </span>
            </div>
            {quote.travelWaivedReason && (
              <p className="text-xs text-[#89917A]">{quote.travelWaivedReason}</p>
            )}
          </div>

          {entitlementSummary && (
            <div className="border-t border-[#3A3E40] pt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A7AAA5]">Verified Membership</span>
                <span className="font-mono text-[#89917A]">
                  {entitlementSummary.membershipTier.toUpperCase()}
                  {entitlementSummary.labourDiscountPercent > 0
                    ? ` (${entitlementSummary.labourDiscountPercent}% off)`
                    : ""}
                </span>
              </div>
              {entitlementSummary.activePlans.length > 0 && (
                <div>
                  <label className="block mono-label text-[#A7AAA5] mb-1.5">
                    Redeem Included Service Plan Visit
                  </label>
                  <select
                    value={useEntitlementId}
                    onChange={(e) => setUseEntitlementId(e.target.value)}
                    className="w-full border border-[#3A3E40] bg-[#202324] px-3 py-2 text-xs text-[#F4F4F0]"
                  >
                    <option value="">Do not redeem visit</option>
                    {entitlementSummary.activePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.planName} ({p.remainingVisits} remaining)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {!quote.meetsMinimumBooking && (
            <div className="border border-[#89917A] bg-[#89917A]/10 p-3 text-xs text-[#F4F4F0]">
              Minimum booking value for {quote.areaName} is not yet met (shortfall:{" "}
              {formatGBP(quote.minimumShortfallPence)}). Add an extra or upgrade service tier.
            </div>
          )}

          <div className="border-t border-[#3A3E40] pt-4 flex items-baseline justify-between">
            <span className="mono-label text-[#F4F4F0]">Indicative Total</span>
            <span className="text-3xl font-light text-[#F4F4F0]">
              {formatGBP(quote.totalPence)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || !quote.meetsMinimumBooking}
            className="w-full bg-[#89917A] py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Submitting Request..." : "Request Appointment"}
          </button>

          <p className="text-xs text-[#A7AAA5] leading-relaxed">
            No payment is collected now. Bookings are only confirmed after dispatch review.
          </p>
        </div>
      </aside>
    </form>
  );
}
