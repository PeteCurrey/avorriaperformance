import crypto from "crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { answerPart, canMove, getJobByLink, jobFromBooking, jobTotal, JobError, moveJob, writePassports, type Job, type PassportRecord } from "@/lib/control/jobs";
import { ROLES } from "@/lib/control/permissions";
import { permissionsOf, readToken } from "@/lib/control/staff";
import { AlreadyExistsError, deleteRow, getRow, insertRow, listRows, updateRow } from "@/lib/control/store";
import { dayProblem } from "@/lib/dates";
import { createBookingRecord } from "@/lib/store";

const email = `${crypto.randomBytes(4).toString("hex")}@example.test`;
let job: Job;
const made: Array<["jobs" | "passports", string]> = [];

beforeAll(async () => {
  const record = await createBookingRecord({
    postcode: "S10 3AB",
    serviceLocation: "home",
    addressLine: "1 Test Street",
    bikes: [{ bicycleType: "road", makeAndModel: "Test Racer", serviceSlug: "essential-service", extraIds: [] }],
    preferredDate: "2027-01-12",
    preferredWindow: "morning",
    customerName: "Test Rider",
    customerEmail: email,
    customerPhone: "07700900123",
    acceptedTerms: true,
    requestedEarlyStart: true,
    acceptedAdditionalWorkPolicy: true,
  });
  job = jobFromBooking(record, "website");
  await insertRow("jobs", job.reference, job);
  made.push(["jobs", job.reference]);
});
afterAll(async () => {
  for (const [collection, id] of made) await deleteRow(collection, id);
});

const part = (status: "asked" | "approved" | "declined", pence = 3000) => ({ id: "p1", name: "Chain", reason: "Worn", pence, status });

describe("visits", () => {
  it("can only move forward in order", () => {
    expect(canMove("new", "done")).toBe(false);
    expect(canMove("done", "cancelled")).toBe(false);
    expect(() => moveJob({ ...job, status: "done" }, "in_progress")).toThrow(JobError);
  });

  it("can't finish with an unanswered part or an empty record", () => {
    const working: Job = { ...job, status: "in_progress" };
    expect(() => moveJob(working, "done")).toThrow(/Write what was done/);
    expect(() => moveJob({ ...working, parts: [part("asked")] }, "done")).toThrow(/waiting/);
    expect(moveJob({ ...working, bikes: [{ ...job.bikes[0], workDone: "Serviced" }] }, "done").status).toBe("done");
  });

  it("charges only for approved parts, and takes one answer each", () => {
    const before = jobTotal(job);
    const asked = { ...job, status: "confirmed" as const, parts: [part("asked")] };
    expect(jobTotal(asked)).toBe(before);
    const yes = answerPart(asked, "p1", true, "Customer");
    expect(jobTotal(yes)).toBe(before + 3000);
    expect(jobTotal(answerPart(asked, "p1", false, "Customer"))).toBe(before);
    expect(() => answerPart(yes, "p1", false, "Customer")).toThrow(/already answered/);
  });

  it("opens only with the exact private link", async () => {
    expect((await getJobByLink(`${job.reference}.${job.visitKey}`))?.reference).toBe(job.reference);
    for (const bad of [job.reference, `${job.reference}.`, `${job.reference}.wrong`, "AV-NOPE00.key"]) expect(await getJobByLink(bad)).toBeNull();
  });

  it("adds repeat visits to the same Passport, without the owner's name", async () => {
    const done = { ...job, bikes: [{ ...job.bikes[0], workDone: "First visit" }] };
    const first = (await writePassports(done)).bikes[0].passportId!;
    made.push(["passports", first]);
    const again = await writePassports({ ...done, reference: "AV-SECOND" });
    expect(again.bikes[0].passportId).toBe(first);
    await writePassports({ ...done, reference: "AV-SECOND" });
    const saved = (await getRow<PassportRecord>("passports", first))!.data;
    expect(saved.entries).toHaveLength(2);
    expect(JSON.stringify(saved.entries)).not.toContain("Test Rider");
  });
});

describe("storage", () => {
  it("never loses an edit when many arrive at once", async () => {
    await Promise.all(Array.from({ length: 20 }, () => updateRow<Job>("jobs", job.reference, (j) => ({ ...j, minutes: j.minutes + 1 }))));
    expect((await getRow<Job>("jobs", job.reference))!.data.minutes).toBe(job.minutes + 20);
  });
  it("won't add the same record twice", async () => {
    await expect(insertRow("jobs", job.reference, job)).rejects.toBeInstanceOf(AlreadyExistsError);
    expect((await listRows<Job>("jobs")).filter((r) => r.id === job.reference)).toHaveLength(1);
  });
  it("refuses, rather than pretending, when there's no database", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    await expect(listRows("jobs")).rejects.toThrow(/isn't connected/);
    vi.unstubAllEnvs();
  });
});

describe("staff", () => {
  it("gives owners everything and technicians only their own jobs", () => {
    expect(permissionsOf({ role: "owner", permissions: [] })).toContain("team");
    expect(ROLES.technician.permissions).toEqual(["jobs_own"]);
    expect(ROLES.manager.permissions).not.toContain("team");
  });
  it("rejects a forged or damaged session", () => {
    const body = Buffer.from(JSON.stringify({ id: "staff-owner", v: 1, exp: Date.now() + 1e6 })).toString("base64url");
    for (const token of [undefined, "", body, `${body}.nope`, `.${body}`]) expect(readToken(token)).toBeNull();
  });
});

it("explains why a day can't be booked", () => {
  const a = { firstDate: "2027-01-11", sundays: false, unavailable: ["2027-01-13"] };
  expect(dayProblem("2027-01-12", a)).toBeNull();
  expect(dayProblem("2027-01-10", a)).toMatch(/earliest/);
  expect(dayProblem("2027-01-17", a)).toMatch(/Sundays/);
  expect(dayProblem("2027-01-13", a)).toMatch(/full/);
  expect(dayProblem("not a date", a)).toBe("Pick a day.");
});
