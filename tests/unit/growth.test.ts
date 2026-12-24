import crypto from "crypto";
import { afterAll, describe, expect, it } from "vitest";
import { confirmJob, placeBooking } from "@/lib/control/bookings";
import { clientId, garage, type Client, type ClientRecord } from "@/lib/control/clients";
import { answerFault, bookFaults, checkAnswered, closeFault, faultsFor, faultsForJob, fleetState, makeTags, releaseFaults, replaceTag, reportFault, retireBike, scan, settleFaults, tagsFor, withBike, type Fault } from "@/lib/control/fleet";
import { getJob, writePassports, type Job, type PassportRecord } from "@/lib/control/jobs";
import { dueBikes, findSlot, getOffer, isFree, takeOffer, type Offer } from "@/lib/control/offers";
import { reminderKey, remindersOff, setReminders } from "@/lib/control/reminders";
import { addDays, today } from "@/lib/control/settings";
import { nearbyDays, sectorOf } from "@/lib/control/street";
import { deleteRow, insertRow, listRows, type Collection } from "@/lib/control/store";
import { dayProblem } from "@/lib/dates";
import { createBookingRecord } from "@/lib/store";
import type { BookingRequestInput } from "@/types/domain";

const made: Array<[Collection, string]> = [];
afterAll(async () => {
  for (const [c, id] of made) await deleteRow(c, id);
});

const run = crypto.randomBytes(4).toString("hex");
const availability = { paused: false, pausedMessage: "", firstDate: addDays(today(), 1), sundays: false, unavailable: [] as string[] };
const weekday = (from: number) => {
  let d = addDays(today(), from);
  while (dayProblem(d, availability)) d = addDays(d, 1);
  return d;
};

const job = (over: Partial<Job>): Job => ({
  reference: "AV-1", visitKey: "k", source: "website", status: "confirmed", date: weekday(5), window: "morning", time: "09:00", customer: { name: "Host", email: "host@example.test", phone: "0" }, address: "1 Lane",
  postcode: "S10 3AB", areaName: "Sheffield", place: "home", bikes: [], labourPence: 5600, callOutPence: 1500, travelFeePence: 0, minutes: 60, parts: [], notes: [], history: [], ...over,
});

const booking = (over: Partial<BookingRequestInput>): BookingRequestInput => ({
  postcode: "S10 3AB", serviceLocation: "home", addressLine: "1 Test Lane", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-service", extraIds: [] }],
  preferredDate: weekday(5), preferredWindow: "morning", customerName: "Test", customerEmail: `growth-${run}@example.test`, customerPhone: "07700 900123", acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true, noReminders: false, ...over,
});

describe("Street Days", () => {
  const rules = { max: 2, availability };
  it("match the few streets around a visit, and nothing wider", () => {
    expect(sectorOf("s103ab")).toBe("S10 3");
    expect(sectorOf("DN1 1AA")).toBe("DN1 1");
    expect(sectorOf("S10")).toBeNull();
    expect(nearbyDays([job({})], "S10 3QT", rules)).toHaveLength(1);
    expect(nearbyDays([job({})], "S10 4QT", rules)).toHaveLength(0);
    expect(nearbyDays([job({})], "S1 3QT", rules)).toHaveLength(0);
  });
  it("need a confirmed visit that isn't your own", () => {
    expect(nearbyDays([job({ status: "new" })], "S10 3QT", rules)).toHaveLength(0);
    expect(nearbyDays([job({ status: "cancelled" })], "S10 3QT", rules)).toHaveLength(0);
    expect(nearbyDays([job({})], "S10 3QT", rules, "HOST@example.test")).toHaveLength(0);
    expect(nearbyDays([job({ date: today() })], "S10 3QT", rules)).toHaveLength(0);
  });
  it("close when enough neighbours have joined", () => {
    const joiner = job({ status: "new", joined: true });
    expect(nearbyDays([job({}), joiner], "S10 3QT", rules)).toHaveLength(1);
    expect(nearbyDays([job({}), joiner, joiner], "S10 3QT", rules)).toHaveLength(0);
  });
  it("take the call-out off both visits, and tell nobody whose they are", async () => {
    const postcode = "S11 7AA";
    const host = await createBookingRecord(booking({ postcode }));
    const neighbour = await createBookingRecord(booking({ postcode: "S11 7BB", customerEmail: `n-${run}@example.test` }), "website", { joined: true });
    made.push(["jobs", host.reference], ["jobs", neighbour.reference]);
    expect(host.callOutPence).toBe(1500);
    expect(neighbour.callOutPence).toBe(0);
    await placeBooking(host);
    await placeBooking(neighbour);
    const slot = { date: host.payload.preferredDate, time: "09:00" };
    expect((await confirmJob(host.reference, "t", "t", slot))!.callOutPence).toBe(1500);
    await confirmJob(neighbour.reference, "t", "t", { ...slot, time: "11:00" });
    expect((await getJob(host.reference))!.callOutPence).toBe(0);
    expect((await getJob(host.reference))!.streetCode).toMatch(/^[\w-]{12}$/);
  });
});

describe("fleet tags", () => {
  const email = `fleet-${run}@example.test`;
  const id = clientId(email);
  const bikes = [{ id: "b1", name: "Brompton C Line", type: "hybrid-commuter" as const, label: "Pool 1" }, { id: "b2", name: "Brompton C Line", type: "hybrid-commuter" as const, label: "Pool 2" }];
  const client = { id, name: "Fleet Manager", email, company: "Co", phone: "0", address: "", postcode: "", place: "workplace", bikes, messages: [], sessionVersion: 1 } as Client;
  const report = { kind: "brakes" as const, text: "Lever pulls to the bar", rideable: false, reporter: "Sam" };

  it("follow a fault from the scan to the safety record", async () => {
    const { id: _id, ...record } = client;
    void _id;
    await insertRow<ClientRecord>("clients", id, record);
    made.push(["clients", id]);
    expect(await makeTags(client)).toBe(2);
    expect(await makeTags(client)).toBe(0);
    const codes = await tagsFor(id);
    const found = (await scan(codes.get("b1")!.toLowerCase()))!;
    expect(found.bike.label).toBe("Pool 1");
    expect((await reportFault(found, report)).status).toBe("open");
    const [row] = await faultsFor(id);
    made.push(["faults", row.id]);
    expect((await scan(codes.get("b1")!))!.faults).toHaveLength(1);
    expect((await scan(codes.get("b2")!))!.faults).toHaveLength(0);

    // Booked, called off, booked again.
    const visit = await createBookingRecord(booking({ customerEmail: email, bikes: [{ bicycleType: "hybrid-commuter", makeAndModel: "Brompton C Line", serviceSlug: "essential-check", extraIds: [], savedBikeId: "b1", label: "Pool 1" }] }), "fleet", { po: "PO-7" });
    made.push(["jobs", visit.reference]);
    const placed = await placeBooking(visit);
    expect(placed).toMatchObject({ po: "PO-7", source: "fleet", bikes: [{ bikeId: "b1", label: "Pool 1" }] });
    await bookFaults(id, ["b1"], visit.reference);
    await releaseFaults(visit.reference);
    expect((await faultsFor(id))[0].data).toMatchObject({ status: "open" });
    await bookFaults(id, ["b1"], visit.reference);

    // A second report on a bike that's already booked joins the same visit.
    const second = await reportFault((await scan(codes.get("b1")!))!, { ...report, kind: "lights", rideable: true });
    expect(second).toMatchObject({ status: "booked", jobRef: visit.reference });
    const faults = await faultsForJob(visit.reference);
    faults.forEach((f) => made.push(["faults", f.id]));
    expect(() => checkAnswered(faults)).toThrow(/is fixed first/);
    const brakes = faults.find((f) => f.data.kind === "brakes")!;
    const lights = faults.find((f) => f.data.kind === "lights")!;
    await expect(answerFault("AV-OTHER", brakes.id, "Eng", true, "")).rejects.toThrow();
    await answerFault(visit.reference, brakes.id, "Eng", true, "New cable");
    await answerFault(visit.reference, lights.id, "Eng", false, "Needs a new dynamo");
    expect(() => checkAnswered([])).not.toThrow();
    await settleFaults((await getJob(visit.reference))!);
    const after = await faultsFor(id);
    expect(after.find((f) => f.id === brakes.id)!.data).toMatchObject({ status: "closed", closed: { who: "Eng" } });
    expect(after.find((f) => f.id === lights.id)!.data).toMatchObject({ status: "open" });
    expect(after.find((f) => f.id === lights.id)!.data.jobRef).toBeUndefined();
  });

  it("only let the owner close a report", async () => {
    const open = (await faultsFor(id)).find((f) => f.data.status === "open")!;
    await expect(closeFault("someone-else", open.id, "Thief", "x")).rejects.toThrow(/isn't on your list/);
    expect((await closeFault(id, open.id, "Manager", "Fitted a dynamo"))!.closed!.how).toBe("Fitted a dynamo");
  });

  it("stop working when they're replaced or the bike goes", async () => {
    const old = (await tagsFor(id)).get("b1")!;
    await replaceTag(client, "b1");
    expect(await scan(old)).toBeNull();
    const now = (await tagsFor(id)).get("b1")!;
    expect(now).not.toBe(old);
    for (const b of ["b1", "b2"]) await retireBike(client, b);
    expect(await scan(now)).toBeNull();
    expect((await tagsFor(id)).size).toBe(0);
    expect(await scan("../../etc")).toBeNull();
  });

  it("show the worst thing known about a bike", () => {
    const f = (over: Partial<Fault>) => ({ status: "open", rideable: true, ...over }) as Fault;
    expect(fleetState([], undefined, "2027-01-15")).toBe("clear");
    expect(fleetState([], "2027-01-10", "2027-01-15")).toBe("attention");
    expect(fleetState([f({})], undefined, "2027-01-15")).toBe("attention");
    expect(fleetState([f({}), f({ rideable: false, status: "booked" })], undefined, "2027-01-15")).toBe("off");
    expect(fleetState([f({ rideable: false, status: "closed" })], undefined, "2027-01-15")).toBe("clear");
  });

  it("keep two bikes of the same model apart", async () => {
    const p = (pid: string, bikeId?: string) => ({ id: pid, version: 1, createdAt: "", data: { bike: "Brompton C Line", type: "hybrid-commuter" as const, ownerEmail: email, bikeId, entries: [] } });
    const list = garage({ bikes }, [], [p("AVP-2", "b2"), p("AVP-1", "b1")]);
    expect(list.map((b) => [b.label, b.passportId])).toEqual([["Pool 1", "AVP-1"], ["Pool 2", "AVP-2"]]);
    const entry = (bikeId: string) => ({ type: "hybrid-commuter" as const, name: "Brompton C Line", serviceSlug: "essential-check", extraIds: [], checksDone: [], readings: {}, workDone: "ok", dueNext: "", bikeId });
    const first = await writePassports(job({ reference: `W1-${run}`, customer: { name: "", email, phone: "" }, bikes: [entry("b1"), entry("b2")] }));
    const again = await writePassports(job({ reference: `W2-${run}`, customer: { name: "", email, phone: "" }, bikes: [entry("b2")] }));
    first.bikes.forEach((b) => made.push(["passports", b.passportId!]));
    expect(first.bikes[0].passportId).not.toBe(first.bikes[1].passportId);
    expect(again.bikes[0].passportId).toBe(first.bikes[1].passportId);
  });

  it("add a bike to a visit without putting a charge back on", () => {
    const bike = { id: "b9", name: "Gazelle", type: "road" as const, label: "Pool 9" };
    const hosted = withBike(job({ callOutPence: 0 }), bike, "essential-check");
    expect(hosted).toMatchObject({ callOutPence: 0, labourPence: 9600 });
    expect(() => withBike(hosted, bike, "essential-check")).toThrow(/already/);
    expect(() => withBike(job({ status: "in_progress" }), bike, "essential-check")).toThrow(/started/);
    expect(() => withBike(job({ bikes: Array.from({ length: 11 }, (_, i) => ({ type: "road" as const, name: "x", serviceSlug: "essential-check", extraIds: [], checksDone: [], readings: {}, workDone: "", dueNext: "", bikeId: `x${i}` })) }), bike, "essential-check")).toThrow(/one day/);
  });
});

describe("service offers", () => {
  const email = `due-${run}@example.test`;
  const last = job({ reference: "AV-LAST", status: "done", reminders: true, customer: { name: "Pat", email, phone: "0" }, date: addDays(today(), -200) });
  const passport = (dueDate?: string): { id: string; version: number; createdAt: string; data: PassportRecord } => ({
    id: "AVP-D", version: 1, createdAt: "", data: { bike: "Trek", type: "road", ownerEmail: email, entries: [{ jobReference: "AV-LAST", date: last.date, service: "", workDone: "", parts: [], readings: {}, dueNext: "New chain", dueDate, dueService: "essential-service" }] },
  });
  const due = (over: Partial<Parameters<typeof dueBikes>[0]> = {}) => dueBikes({ passports: [passport(addDays(today(), 7))], jobs: [last], offers: [], optouts: new Set(), day: today(), ...over });

  it("list only bikes that are due and people who agreed", () => {
    expect(due()).toMatchObject([{ why: "New chain", asked: true }]);
    expect(due({ passports: [passport(addDays(today(), 60))] })).toHaveLength(0);
    expect(due({ passports: [passport()] })).toHaveLength(0);
    expect(due({ jobs: [{ ...last, reminders: false }] })).toHaveLength(0);
    expect(due({ jobs: [{ ...last, reminders: undefined }] })).toMatchObject([{ asked: false }]);
    expect(due({ optouts: new Set([reminderKey(email.toUpperCase())]) })).toHaveLength(0);
  });
  it("leave someone alone if it's booked or they've just been asked", () => {
    const booked = job({ status: "new", customer: last.customer, bikes: [{ type: "road", name: "trek ", serviceSlug: "essential-service", extraIds: [], checksDone: [], readings: {}, workDone: "", dueNext: "" }] });
    expect(due({ jobs: [last, booked] })).toHaveLength(0);
    const offer = (over: Partial<Offer>) => ({ passportId: "AVP-D", status: "declined", at: new Date().toISOString(), until: today(), ...over }) as Offer;
    expect(due({ offers: [offer({})] })).toHaveLength(0);
    expect(due({ offers: [offer({ at: addDays(today(), -40) })] })).toHaveLength(1);
    expect(due({ offers: [offer({ status: "withdrawn" })] })).toHaveLength(1);
  });
  it("find a gap beside a visit nearby, and never double-book", () => {
    const near = job({ time: "09:00", minutes: 60 });
    expect(findSlot([near], [], "S10 3QT", 75, availability)).toMatchObject({ date: near.date, time: "10:30", joined: true });
    expect(findSlot([near], [], "S10 5QT", 75, availability)).toMatchObject({ joined: false });
    expect(findSlot([near], [], "S11 5QT", 75, availability)).toBeNull();
    expect(findSlot([near], [], "S10 3QT", 75, availability, "host@example.test")).toMatchObject({ joined: false });
    const busy = { date: near.date, time: "10:30", minutes: 400 };
    expect(findSlot([near], [busy], "S10 3QT", 75, availability)).toBeNull();
    expect(isFree([], { date: near.date, time: "17:00" }, 60)).toBe(false);
  });

  const offer = (over: Partial<Offer>): Offer => ({
    passportId: "AVP-D", bike: { name: "Trek", type: "road" }, serviceSlug: "essential-service", why: "", customer: last.customer, address: "1 Lane", postcode: "S12 2AA", place: "home", date: weekday(20), time: "10:00",
    joined: false, labourPence: 5000, callOutPence: 1500, travelFeePence: 0, until: addDays(today(), 3), status: "sent", who: "t", at: new Date().toISOString(), ...over,
  });
  const save = async (o: Offer) => {
    const token = crypto.randomBytes(24).toString("base64url");
    await insertRow("offers", token, o);
    made.push(["offers", token]);
    return token;
  };
  it("book once, at the price offered, even if two taps land together", async () => {
    const token = await save(offer({}));
    const results = await Promise.allSettled([takeOffer(token), takeOffer(token)]);
    const booked = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    booked.forEach((j) => made.push(["jobs", j.reference]));
    expect(booked).toHaveLength(1);
    expect(booked[0]).toMatchObject({ status: "confirmed", labourPence: 5000, callOutPence: 1500, time: "10:00", source: "reminder", reminders: true });
    expect((await getOffer(token))!.status).toBe("taken");
  });
  it("refuse a time that's gone or an offer that's run out, and leave the offer as it was", async () => {
    const clash = await save(offer({}));
    await expect(takeOffer(clash)).rejects.toThrow(/has gone/);
    expect((await getOffer(clash))!.status).toBe("sent");
    await expect(takeOffer(await save(offer({ until: addDays(today(), -1), time: "14:00" })))).rejects.toThrow(/has gone/);
    await expect(takeOffer(await save(offer({ status: "withdrawn", time: "14:00" })))).rejects.toThrow();
    expect(await getOffer("nope")).toBeNull();
  });
  it("remember a no without keeping the email address", async () => {
    await setReminders(email, false);
    expect(await remindersOff(` ${email.toUpperCase()}`)).toBe(true);
    expect(JSON.stringify(await listRows("optouts"))).not.toContain(email);
    await setReminders(email, true);
    expect(await remindersOff(email)).toBe(false);
  });
});
