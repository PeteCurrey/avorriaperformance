import { SERVICE_AREAS } from "@/data/areas";
import { getServiceBySlug } from "@/data/services";
import { CoverageZone, ServiceArea } from "@/types/domain";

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
      message: "Enter a valid UK postcode to check mobile workshop coverage.",
    };
  }

  for (const area of SERVICE_AREAS) {
    if (area.postcodePrefixes.includes(outward)) {
      const feeText =
        area.travelFeePence === 0
          ? "No travel charge (Zone A)."
          : `£${(area.travelFeePence / 100).toFixed(0)} travel contribution (${area.zone.toUpperCase()}).`;
      return {
        matched: true,
        area,
        zone: area.zone,
        travelFeePence: area.travelFeePence,
        minimumBookingPence: area.minimumBookingPence,
        message: `${area.name} (${area.region}) covered — ${feeText}`,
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
      "Outside our current South Yorkshire & East Midlands launch zones. Submit a request or contact us for multi-bike or commercial route scheduling.",
  };
}

export interface QuoteInputBike {
  serviceSlug: string;
  extraIds: string[];
}

export interface QuoteSummary {
  subtotalPence: number;
  travelFeePence: number;
  totalPence: number;
  estimatedDurationMinutes: number;
  meetsMinimumBooking: boolean;
  minimumShortfallPence: number;
  areaName: string;
  zone: CoverageZone;
  travelWaivedReason: string | null;
}

export function calculateBookingQuote(
  rawPostcode: string,
  bikes: QuoteInputBike[],
): QuoteSummary {
  const lookup = lookupPostcodeArea(rawPostcode);
  let subtotalPence = 0;
  let estimatedDurationMinutes = 0;

  for (const bike of bikes) {
    const service = getServiceBySlug(bike.serviceSlug);
    if (!service) continue;
    subtotalPence += service.pricePence;
    estimatedDurationMinutes += service.estimatedDurationMinutes;

    for (const extraId of bike.extraIds) {
      const extra = service.optionalExtras.find((e) => e.id === extraId);
      if (extra) {
        subtotalPence += extra.pricePence;
      }
    }
  }

  let travelFeePence = lookup.travelFeePence;
  let travelWaivedReason: string | null = null;

  // Waive Zone B travel fee on multi-bike bookings or bookings >= £150
  if (lookup.zone === "zone-b" && (bikes.length >= 2 || subtotalPence >= 15000)) {
    travelFeePence = 0;
    travelWaivedReason =
      bikes.length >= 2
        ? "Zone B travel fee waived for multi-bike booking."
        : "Zone B travel fee waived on bookings of £150 or more.";
  }

  const meetsMinimumBooking =
    !lookup.matched || subtotalPence >= lookup.minimumBookingPence;
  const minimumShortfallPence = meetsMinimumBooking
    ? 0
    : Math.max(0, lookup.minimumBookingPence - subtotalPence);

  return {
    subtotalPence,
    travelFeePence,
    totalPence: subtotalPence + travelFeePence,
    estimatedDurationMinutes,
    meetsMinimumBooking,
    minimumShortfallPence,
    areaName: lookup.area?.name ?? "Extended / Unlisted Area",
    zone: lookup.zone,
    travelWaivedReason,
  };
}
