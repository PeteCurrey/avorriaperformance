import { describe, expect, it } from "vitest";
import { CARE_VISITS, MEMBERSHIP_PLANS } from "@/data/memberships";

describe("Care plans", () => {
  it.each(["avorria-plus", "avorria-performance"] as const)(
    "%s costs less than booking the same visits separately",
    (id) => {
      const plan = MEMBERSHIP_PLANS.find((p) => p.id === id)!;
      const separately = CARE_VISITS[id].reduce((sum, v) => sum + v.pence, 0);
      expect(plan.monthlyPricePence * 12).toBeLessThan(separately);
      expect(plan.annualPricePence).toBeLessThan(plan.monthlyPricePence * 12);
    },
  );
});
