import { afterEach, describe, expect, it, vi } from "vitest";
import { ipFrom } from "@/lib/client-ip";

afterEach(() => vi.unstubAllGlobals());

describe("visitor address", () => {
  const headers = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2", "cf-connecting-ip": "2.2.2.2" });

  it("ignores a made-up x-forwarded-for on Cloudflare", () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    expect(ipFrom(headers)).toBe("2.2.2.2");
  });

  it("uses x-forwarded-for elsewhere", () => {
    expect(ipFrom(headers)).toBe("1.1.1.1");
  });
});
