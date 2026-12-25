import crypto from "crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { countOffStock, listShelf, type StockItem } from "@/lib/control/field";
import { amountDue, jobFromBooking, jobTotal, writePassports } from "@/lib/control/jobs";
import { deleteRow, getRow, insertRow } from "@/lib/control/store";
import { createBookingRecord } from "@/lib/store";

const ids = { shelf: `test-${crypto.randomUUID()}`, empty: `test-${crypto.randomUUID()}`, part: `test-${crypto.randomUUID()}` };
const item = (rest: Partial<StockItem>): StockItem => ({ name: "Test sealant", code: "SECRET", pence: 1500, quantity: 2, lowAt: 0, ...rest });

beforeAll(async () => {
  await insertRow<StockItem>("stock", ids.shelf, item({ shelf: "care", about: "One top-up" }));
  await insertRow<StockItem>("stock", ids.empty, item({ shelf: "fuel", quantity: 0 }));
  await insertRow<StockItem>("stock", ids.part, item({}));
});
afterAll(async () => {
  for (const id of Object.values(ids)) await deleteRow("stock", id);
});

const book = (shelf?: Array<{ id: string; name: string; pence: number }>) =>
  createBookingRecord({
    postcode: "S10 3AB", serviceLocation: "home", addressLine: "1 Test Road",
    bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-check", extraIds: [] }],
    ...(shelf ? { shelf } : {}),
    preferredDate: "2027-01-15", preferredWindow: "morning", customerName: "Pat Hill", customerEmail: `${crypto.randomUUID()}@example.test`, customerPhone: "07700900123",
    acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true,
  });

describe("van shop", () => {
  it("lists only shelf items that are in stock, without our codes or counts", async () => {
    const mine = (await listShelf()).filter((i) => Object.values(ids).includes(i.id));
    expect(mine).toEqual([{ id: ids.shelf, name: "Test sealant", about: "One top-up", pence: 1500, shelf: "care" }]);
  });

  it("adds to the bill and never takes the call-out charge off", async () => {
    const shelf = [{ id: ids.shelf, name: "Test sealant", pence: 9900 }];
    const [plain, withShelf] = [await book(), await book(shelf)].map((r) => jobFromBooking(r, "website"));
    expect(withShelf.callOutPence).toBe(plain.callOutPence);
    expect(withShelf.callOutPence).toBeGreaterThan(0);
    expect(jobTotal(withShelf)).toBe(jobTotal(plain) + 9900);
  });

  it("is part of what they pay once the work is done, but not of a late fee", async () => {
    const job = { ...jobFromBooking(await book([{ id: ids.shelf, name: "Test sealant", pence: 1500 }]), "website"), credit: [] };
    expect(amountDue(job)).toBe(0);
    expect(amountDue({ ...job, status: "done" })).toBe(jobTotal(job));
    expect(amountDue({ ...job, status: "cancelled", lateFeePence: 2000 })).toBe(2000);
  });

  it("counts off stock but stays out of the Passport", async () => {
    const job = jobFromBooking(await book([{ id: ids.shelf, name: "Test sealant", pence: 1500 }]), "website");
    await countOffStock(job);
    expect((await getRow<StockItem>("stock", ids.shelf))!.data.quantity).toBe(1);
    const done = await writePassports(job);
    const id = done.bikes[0].passportId!;
    expect((await getRow<{ entries: Array<{ parts: string[] }> }>("passports", id))!.data.entries[0].parts).toEqual([]);
    await deleteRow("passports", id);
  });
});
