import { describe, expect, it, vi } from "vitest";
import { triage, triageByRules } from "@/lib/ai/triage";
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

describe("jobs the desk must not mis-sell", () => {
  it.each(["ebike battery smells hot and is swollen", "there's smoke coming from the battery", "my battery is bulging"])(
    "never offers a visit for a dangerous battery: %s",
    async (description) => {
      const result = await triage({ description });
      expect(result.bookable).toBe(false);
      expect(result.rideStatus).toBe("stop");
    },
  );

  it("still books ordinary battery questions", async () => {
    expect((await triage({ description: "my battery range has dropped this winter" })).bookable).toBe(true);
  });

  it.each(["crack in the carbon frame near the bottom bracket", "I crashed and the fork is bent"])(
    "sends possible structural damage to a check, not a big service: %s",
    (description) => {
      const result = triageByRules({ description });
      expect(result.service.slug).toBe("essential-check");
      expect(result.rideStatus).toBe("stop");
    },
  );
});

describe("demo mode", () => {
  it("can never be switched on in a Vercel deployment", () => {
    expect(isDemoMode({ NODE_ENV: "production", VERCEL: "1", AVORRIA_DEMO_MODE: "1" })).toBe(false);
    expect(isDemoMode({ NODE_ENV: "production" })).toBe(false);
  });

  it("can never be switched on in a Cloudflare Worker", () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    expect(isDemoMode({ NODE_ENV: "production", AVORRIA_DEMO_MODE: "1" })).toBe(false);
    vi.unstubAllGlobals();
  });
});
