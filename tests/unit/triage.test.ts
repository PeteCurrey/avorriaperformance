import { describe, expect, it } from "vitest";
import { triageByRules } from "@/lib/ai/triage";
import { isDemoMode } from "@/lib/runtime-mode";

describe("rule-based triage", () => {
  it.each([
    ["my gears skip under load", "drivetrain"],
    ["fork feels harsh and leaves an oily ring", "suspension"],
    ["squealing disc brakes", "brake-bleeding"],
    ["something odd I can't describe", "essential-check"],
  ])("matches %s to %s", (description, slug) => {
    const result = triageByRules({ description });
    expect(result.source).toBe("rules");
    expect(result.service.slug).toBe(slug);
  });

  it.each(["there is a crack near the head tube", "my brakes don't work", "e-bike battery smells hot, battery hot"])(
    "tells the rider to stop: %s",
    (description) => expect(triageByRules({ description }).rideStatus).toBe("stop"),
  );
});

describe("demo mode", () => {
  it("can never be switched on in a Vercel deployment", () => {
    expect(isDemoMode({ NODE_ENV: "production", VERCEL: "1", AVORRIA_DEMO_MODE: "1" })).toBe(false);
    expect(isDemoMode({ NODE_ENV: "production" })).toBe(false);
  });
});
