import { allExtras } from "@/data/add-ons";
import { SERVICE_AREAS } from "@/data/areas";
import { CALL_OUT_FREE_FROM_PENCE, CALL_OUT_PENCE, getServiceBySlug } from "@/data/services";
import { CoverageZone, ServiceArea, ServiceExtra, ServiceItem } from "@/types/domain";

export interface PostcodeLookupResult {
  matched: boolean;
  area: ServiceArea | null;
  zone: CoverageZone;
  travelFeePence: number;
  minimumBookingPence: number;
  message: string;
}

export function normalisePostcode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, " ");
}

export function extractOutwardPrefix(postcode: string): string {
  const clean = postcode.trim().toUpperCase().replace(/\s+/g, "");
  if (clean.length < 2) return clean;
  // Standard UK postcode: outward code is everything except the last 3 characters (inward code)
  // If user only typed outward code (2-4 chars), use it directly.
  if (clean.length <= 4) {
    return clean;
  }
  return clean.slice(0, clean.length - 3);
}

export function lookupPostcodeArea(rawPostcode: string): PostcodeLookupResult {
  const outward = extractOutwardPrefix(rawPostcode);
  if (!outward) {
    return {
      matched: false,
      area: null,
      zone: "out-of-area",
      travelFeePence: 0,
      minimumBookingPence: 0,
      message: "Enter a UK postcode.",
    };
  }

  for (const area of SERVICE_AREAS) {
    if (area.postcodePrefixes.includes(outward)) {
      const feeText =
        area.travelFeePence === 0
          ? "No travel charge."
          : `£${(area.travelFeePence / 100).toFixed(0)} travel.`;
      return {
        matched: true,
        area,
        zone: area.zone,
        travelFeePence: area.travelFeePence,
        minimumBookingPence: area.minimumBookingPence,
        message: `We cover ${area.name}. ${feeText}`,
      };
    }
  }

  return {
    matched: false,
    area: null,
    zone: "out-of-area",
    travelFeePence: 0,
    minimumBookingPence: 0,
    message:
      "We don't cover this postcode yet. You can still send a request, and we'll tell you if we can make it work.",
  };
}

export interface QuoteInputBike {
  serviceSlug: string;
  extraIds: string[];
}

export interface QuoteSummary {
  subtotalPence: number;
  callOutPence: number;
  travelFeePence: number;
  totalPence: number;
  estimatedDurationMinutes: number;
  meetsMinimumBooking: boolean;
  minimumShortfallPence: number;
  areaName: string;
  zone: CoverageZone;
  travelWaivedReason: string | null;
}

/** Known extras and add-ons only, each once, and only the dearest of any set of alternatives. */
export function chargeableExtras(service: ServiceItem, extraIds: string[]): ServiceExtra[] {
  const picked = allExtras(service).filter((e) => extraIds.includes(e.id));
  return picked.filter(
    (e) =>
      !e.group ||
      e === picked.filter((x) => x.group === e.group).reduce((top, x) => (x.pricePence > top.pricePence ? x : top)),
  );
}

export function calculateBookingQuote(
  rawPostcode: string,
  bikes: QuoteInputBike[],
  /** Care members and included visits pay no call-out or travel. */
  options: { waiveVisitCharges?: boolean } = {},
): QuoteSummary {
  const lookup = lookupPostcodeArea(rawPostcode);
  let subtotalPence = 0;
  let estimatedDurationMinutes = 0;

  for (const bike of bikes) {
    const service = getServiceBySlug(bike.serviceSlug);
    if (!service) continue;
    subtotalPence += service.pricePence;
    estimatedDurationMinutes += service.estimatedDurationMinutes;

    for (const extra of chargeableExtras(service, bike.extraIds)) {
      subtotalPence += extra.pricePence;
      estimatedDurationMinutes += extra.minutes ?? 0;
    }
  }

  const callOutPence =
    subtotalPence > 0 && subtotalPence < CALL_OUT_FREE_FROM_PENCE && !options.waiveVisitCharges ? CALL_OUT_PENCE : 0;
  let travelFeePence = options.waiveVisitCharges ? 0 : lookup.travelFeePence;
  let travelWaivedReason: string | null = null;

  // Waive Zone B travel fee on multi-bike bookings or bookings >= £150
  if (!options.waiveVisitCharges && lookup.zone === "zone-b" && (bikes.length >= 2 || subtotalPence >= 15000)) {
    travelFeePence = 0;
    travelWaivedReason =
      bikes.length >= 2
        ? "No travel charge, because you've booked more than one bike."
        : "No travel charge, because you've spent £150 or more.";
  }

  // The minimum is there to make a trip worthwhile. When the van is already nearby, it doesn't apply.
  const meetsMinimumBooking =
    !lookup.matched || Boolean(options.waiveVisitCharges) || subtotalPence >= lookup.minimumBookingPence;
  const minimumShortfallPence = meetsMinimumBooking
    ? 0
    : Math.max(0, lookup.minimumBookingPence - subtotalPence);

  return {
    subtotalPence,
    callOutPence,
    travelFeePence,
    totalPence: subtotalPence + callOutPence + travelFeePence,
    estimatedDurationMinutes,
    meetsMinimumBooking,
    minimumShortfallPence,
    areaName: lookup.area?.name ?? "Outside our area",
    zone: lookup.zone,
    travelWaivedReason,
  };
}
