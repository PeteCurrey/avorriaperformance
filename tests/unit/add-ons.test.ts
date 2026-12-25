import { describe, expect, it } from "vitest";
import { addOnsFor, allExtras, carryExtras, checksFor, STEP_UP } from "@/data/add-ons";
import { getPublishedServices, getServiceBySlug } from "@/data/services";
import { calculateBookingQuote, chargeableExtras } from "@/lib/booking-calculator";
import { jobFromBooking, writePassports } from "@/lib/control/jobs";
import { deleteRow, getRow } from "@/lib/control/store";
import { createBookingRecord } from "@/lib/store";
import { bookingRequestSchema } from "@/lib/validation";
import type { BicycleType } from "@/types/domain";

const get = (slug: string) => getServiceBySlug(slug)!;
const ids = (slug: string, type?: BicycleType) => addOnsFor(get(slug), type).map((a) => a.id);
const booking = (serviceSlug: string, bicycleType: BicycleType, extraIds: string[]) => ({
  postcode: "S10 3AB", serviceLocation: "home" as const, addressLine: "1 Test Road",
  bikes: [{ bicycleType, makeAndModel: "Test Bike", serviceSlug, extraIds }],
  preferredDate: "2027-01-15", preferredWindow: "morning" as const, customerName: "Pat Hill", customerEmail: `${crypto.randomUUID()}@example.test`, customerPhone: "07700900123",
  acceptedTerms: true as const, requestedEarlyStart: true as const, acceptedAdditionalWorkPolicy: true as const,
});

describe("add-ons", () => {
  it("offers something with every service, never itself, and no id or group twice", () => {
    for (const s of getPublishedServices()) {
      const added = addOnsFor(s);
      expect(added.length, s.slug).toBeGreaterThan(0);
      expect(added.some((a) => a.serviceSlug === s.slug), s.slug).toBe(false);
      const all = allExtras(s).map((x) => x.id);
      expect(new Set(all).size, s.slug).toBe(all.length);
      const own = s.optionalExtras.map((x) => x.group).filter(Boolean);
      expect(added.some((a) => a.group && own.includes(a.group)), s.slug).toBe(false);
      for (const a of added) expect(a.pricePence > 0 && a.minutes! > 0, a.id).toBe(true);
    }
  });

  it("goes with the bike: a mountain bike build gets a fit and suspension, a road one just the fit", () => {
    expect(ids("bike-assembly", "mountain")).toEqual(["add-fit", "add-suspension-setup"]);
    expect(ids("bike-assembly", "road")).toEqual(["add-fit", "add-mudguards"]);
    expect(ids("bike-assembly", "hybrid-commuter")).toEqual(["add-mudguards", "add-rack"]);
  });

  it("costs and takes the same as booking the work itself", () => {
    const price = (slug: string, extraIds: string[]) => calculateBookingQuote("S10 3AB", [{ serviceSlug: slug, extraIds }]);
    const pairs: Array<[string, string, string[]]> = [["add-fit", "bike-setup", []], ["add-suspension-both", "suspension", ["suspension-package"]], ["add-bleed-pair", "brake-bleeding", ["upgrade-to-pair-bleed"]], ["add-tubeless", "wheel-and-bearing", ["tubeless-pair"]]];
    for (const [id, slug, extra] of pairs) {
      const base = price("essential-service", []), added = price("essential-service", [id]), alone = price(slug, extra);
      expect(added.subtotalPence - base.subtotalPence, id).toBe(alone.subtotalPence);
      expect(added.estimatedDurationMinutes - base.estimatedDurationMinutes, id).toBe(alone.estimatedDurationMinutes);
    }
    expect(price("essential-service", ["add-fit"]).callOutPence).toBe(0);
  });

  it("charges one of a set of alternatives", () => {
    expect(chargeableExtras(get("essential-service"), ["add-suspension-setup", "add-suspension-both"]).map((x) => x.id)).toEqual(["add-suspension-both"]);
  });

  it("refuses an add-on that doesn't suit the bike", () => {
    expect(bookingRequestSchema.safeParse(booking("essential-service", "road", ["add-suspension-setup"])).success).toBe(false);
    expect(bookingRequestSchema.safeParse(booking("essential-service", "mountain", ["add-suspension-setup"])).success).toBe(true);
  });

  it("keeps what was picked when stepping up, swapping to the new service's own price", () => {
    for (const [from, { to }] of Object.entries(STEP_UP)) expect(get(to).pricePence, from).toBeGreaterThan(get(from).pricePence);
    expect(carryExtras(["add-fit", "add-bleed-pair", "chain-fit"], get("complete-service"), "road")).toEqual({ kept: ["add-fit", "pair-bleed-addon"], dropped: ["chain-fit"] });
    expect(carryExtras(["add-suspension-setup"], get("essential-service"), "road").kept).toEqual([]);
  });

  it("gives the engineer both checklists and names both in the Passport", async () => {
    const fit = get("bike-setup").includedChecks;
    expect(checksFor(get("bike-assembly"), ["add-fit"])).toEqual([...get("bike-assembly").includedChecks, ...fit]);
    expect(checksFor(get("bike-assembly"), [])).toEqual(get("bike-assembly").includedChecks);
    const done = await writePassports(jobFromBooking(await createBookingRecord(booking("bike-assembly", "road", ["add-fit"])), "website"));
    const id = done.bikes[0].passportId!;
    expect((await getRow<{ entries: Array<{ service: string }> }>("passports", id))!.data.entries[0].service).toBe("New Bike Build, Bike Fit & Set-up");
    await deleteRow("passports", id);
  });
});
