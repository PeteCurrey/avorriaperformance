import { describe, it, expect } from "vitest";
import { getPublishedServices } from "@/data/services";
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
    expect(quote.subtotalPence).toBe(5600 + 4000);
  });

  it("enforces Zone C minimum booking value", () => {
    const lowQuote = calculateBookingQuote("NG1 5FS", [
      { serviceSlug: "essential-check", extraIds: [] },
    ]);
    expect(lowQuote.zone).toBe("zone-c");
    expect(lowQuote.meetsMinimumBooking).toBe(false);
    // The van is already there on a Street Day, so a small job is welcome.
    expect(calculateBookingQuote("DN1 1AA", [{ serviceSlug: "essential-check", extraIds: [] }], { waiveVisitCharges: true }).meetsMinimumBooking).toBe(true);
    expect(lowQuote.minimumShortfallPence).toBe(3900);

    const validQuote = calculateBookingQuote("NG1 5FS", [
      { serviceSlug: "standard-service", extraIds: [] },
    ]);
    expect(validQuote.meetsMinimumBooking).toBe(true);
    expect(validQuote.travelFeePence).toBe(1500);
    expect(validQuote.totalPence).toBe(11400 + 1500);
  });

  it("charges only the dearest of a set of alternatives, and ignores repeats and unknown extras", () => {
    const quote = calculateBookingQuote("S10 3AB", [
      { serviceSlug: "e-bike", extraIds: ["ebike-standard", "ebike-premium", "ebike-premium", "made-up"] },
    ]);
    expect(quote.subtotalPence).toBe(19400);
    expect(quote.estimatedDurationMinutes).toBe(240);
  });

  it("prices single jobs by the job and holds them to the area minimum", () => {
    const one = calculateBookingQuote("S10 3AB", [{ serviceSlug: "repairs", extraIds: ["puncture"] }]);
    expect(one.meetsMinimumBooking).toBe(false);
    const two = calculateBookingQuote("S10 3AB", [{ serviceSlug: "repairs", extraIds: ["puncture", "cassette-fit"] }]);
    expect(two.subtotalPence).toBe(4200);
    expect(two.meetsMinimumBooking).toBe(true);
  });

  it("adds one call-out to visits under £100 of labour, and none from £100", () => {
    const essential = { serviceSlug: "essential-service", extraIds: [] };
    const small = calculateBookingQuote("S10 3AB", [essential]);
    expect([small.callOutPence, small.totalPence]).toEqual([1500, 7100]);
    const two = calculateBookingQuote("S10 3AB", [essential, { serviceSlug: "essential-check", extraIds: [] }]);
    expect([two.subtotalPence, two.callOutPence]).toEqual([9600, 1500]);
    const exact = calculateBookingQuote("S10 3AB", [
      { serviceSlug: "repairs", extraIds: ["rotor-pair", "tyre-pair", "bars-fit"] },
    ]);
    expect([exact.subtotalPence, exact.callOutPence]).toEqual([10000, 0]);
    const ebike = [{ serviceSlug: "e-bike", extraIds: [] }];
    expect(calculateBookingQuote("NG1 5FS", ebike).totalPence).toBe(7900 + 1500 + 1500);
    expect(calculateBookingQuote("NG1 5FS", ebike, { waiveVisitCharges: true }).totalPence).toBe(7900);
  });

  it("matches every total written in an extra's description", () => {
    for (const service of getPublishedServices()) {
      for (const extra of service.optionalExtras) {
        const total = extra.description.match(/^£(\d+) in total/);
        if (total) expect(service.pricePence + extra.pricePence, extra.id).toBe(Number(total[1]) * 100);
      }
      expect(new Set(service.optionalExtras.map((e) => e.id)).size).toBe(service.optionalExtras.length);
    }
  });
});
