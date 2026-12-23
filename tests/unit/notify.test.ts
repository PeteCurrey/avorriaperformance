import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyBooking, notifyMessage } from "@/lib/notify";
import type { BookingRecord } from "@/types/domain";

const record = {
  reference: "AV-TEST01",
  createdAt: "2027-01-01T09:00:00Z",
  status: "pending_dispatch_review",
  zone: "core",
  areaName: "Sheffield",
  estimatedSubtotalPence: 12900,
  termsVersion: "2026-12-23",
  callOutPence: 1500,
  travelFeePence: 0,
  estimatedTotalPence: 12900,
  estimatedDurationMinutes: 120,
  paymentStatus: "not_charged_prelaunch",
  payload: {
    postcode: "S10 3AB",
    serviceLocation: "home",
    addressLine: "14 Oakbrook Road",
    bikes: [{ bicycleType: "road", makeAndModel: "<b>Canyon</b> visit spam.example", serviceSlug: "complete-service", extraIds: [] }],
    additionalNotes: "Side gate is open",
    preferredDate: "2027-01-15",
    preferredWindow: "morning",
    customerName: "Alex Mercer",
    customerEmail: "alex@example.com",
    customerPhone: "07700900123",
    acceptedTerms: true,
    requestedEarlyStart: true,
    acceptedAdditionalWorkPolicy: true,
  },
} as unknown as BookingRecord;

const fetchMock = vi.fn();
const sent = () => fetchMock.mock.calls.map(([, init]) => ({ ...JSON.parse(init.body), key: init.headers["Idempotency-Key"] }));

describe("booking alerts", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.stubEnv("EMAIL_FROM", "Avorria <bookings@example.com>");
    vi.stubEnv("BOOKINGS_ALERT_EMAIL", "owner@example.com");
    fetchMock.mockReset().mockImplementation(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("alerts the owner with everything needed and confirms to the customer", async () => {
    expect(await notifyBooking(record)).toEqual({ ownerAlerted: true, customerEmailed: true });
    const [owner, customer] = sent();
    for (const s of ["we charge £20", "within 14 days of the day we confirm", "To cancel, tell us"]) {
      expect(customer.text).toContain(s);
    }
    expect(owner.to).toEqual(["owner@example.com"]);
    expect(owner.reply_to).toBe("alex@example.com");
    for (const s of ["07700900123", "14 Oakbrook Road", "Friday 15 January 2027", "Complete Service", "£129", "Side gate", "Call-out: £15"]) {
      expect(owner.text).toContain(s);
    }
    expect(owner.html).not.toContain("<b>Canyon");
    expect(customer.to).toEqual(["alex@example.com"]);
    expect(customer.reply_to).toBe("owner@example.com");
    expect(customer.text).toContain("isn't booked until we confirm");
  });

  it("never repeats typed text to the customer's address", async () => {
    await notifyBooking({ ...record, payload: { ...record.payload, preferredDate: "win at spam.example" } });
    await notifyMessage("AV-MSG-1", { name: "Buy at spam.example", email: "victim@example.com", message: "Click spam.example now" });
    for (const m of sent().filter((x) => x.key.startsWith("customer/"))) {
      expect(JSON.stringify(m)).not.toContain("spam.example");
    }
  });

  it("retries a server fault once with the same key, but not a rejection", async () => {
    fetchMock.mockImplementationOnce(async () => new Response("", { status: 500 }));
    expect((await notifyBooking(record)).ownerAlerted).toBe(true);
    expect(sent().filter((m) => m.key === "owner/AV-TEST01")).toHaveLength(2);

    fetchMock.mockReset().mockImplementation(async () => new Response("", { status: 403 }));
    expect(await notifyBooking(record)).toEqual({ ownerAlerted: false, customerEmailed: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("reports failure instead of throwing when mail is down or not set up", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    expect(await notifyBooking(record)).toEqual({ ownerAlerted: false, customerEmailed: false });
    vi.stubEnv("RESEND_API_KEY", "");
    expect(await notifyBooking(record)).toEqual({ ownerAlerted: false, customerEmailed: false });
  });

  it("never sends real mail from a local demo build", async () => {
    vi.stubEnv("VERCEL", "");
    await notifyBooking(record);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
