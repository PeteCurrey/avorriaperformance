import { describe, it, expect } from "vitest";
import {
  extractOutwardPrefix,
  lookupPostcodeArea,
  calculateBookingQuote,
} from "@/lib/booking-calculator";

describe("booking-calculator", () => {
  it("extracts outward postcode prefix accurately", () => {
    expect(extractOutwardPrefix("S10 3AB")).toBe("S10");
    expect(extractOutwardPrefix("NG1 5FS")).toBe("NG1");
    expect(extractOutwardPrefix("DE24 8AA")).toBe("DE24");
    expect(extractOutwardPrefix("S1")).toBe("S1");
  });

  it("matches Zone A postcodes with £0 travel fee", () => {
    const res = lookupPostcodeArea("S10 3AB");
    expect(res.matched).toBe(true);
    expect(res.area?.slug).toBe("sheffield");
    expect(res.zone).toBe("zone-a");
    expect(res.travelFeePence).toBe(0);
  });

  it("waives Zone B travel fee for multi-bike bookings", () => {
    const quote = calculateBookingQuote("DN1 2AA", [
      { serviceSlug: "essential-service", extraIds: [] },
      { serviceSlug: "essential-check", extraIds: [] },
    ]);
    expect(quote.zone).toBe("zone-b");
    expect(quote.travelFeePence).toBe(0);
    expect(quote.travelWaivedReason).toContain("more than one bike");
    expect(quote.subtotalPence).toBe(7900 + 3900);
  });

  it("enforces Zone C minimum booking value", () => {
    const lowQuote = calculateBookingQuote("NG1 5FS", [
      { serviceSlug: "essential-check", extraIds: [] },
    ]);
    expect(lowQuote.zone).toBe("zone-c");
    expect(lowQuote.meetsMinimumBooking).toBe(false);
    expect(lowQuote.minimumShortfallPence).toBe(4000);

    const validQuote = calculateBookingQuote("NG1 5FS", [
      { serviceSlug: "essential-service", extraIds: [] },
    ]);
    expect(validQuote.meetsMinimumBooking).toBe(true);
    expect(validQuote.travelFeePence).toBe(1500);
    expect(validQuote.totalPence).toBe(9400);
  });
});
