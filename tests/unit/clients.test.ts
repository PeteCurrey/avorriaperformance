import crypto from "crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k)! } : undefined),
    set: (k: string, v: string) => void jar.set(k, v),
    delete: (k: string) => void jar.delete(k),
  }),
}));

import { acceptClientLink, changeClientPassword, clientId, garage, makeClientLink, makeClientToken, readClientToken, signInClient, type Client, type ClientRecord } from "@/lib/control/clients";
import { csv } from "@/lib/csv";
import { clashes, countOffStock, isLow, type StockItem } from "@/lib/control/field";
import type { Job } from "@/lib/control/jobs";
import { isOff, readToken } from "@/lib/control/staff";
import { deleteRow, getRow, insertRow, updateRow } from "@/lib/control/store";

const made: string[] = [];
const fresh = () => {
  const email = `${crypto.randomBytes(5).toString("hex")}@example.test`;
  made.push(clientId(email));
  return email;
};
const open = async (email: string, password = "a long password") => {
  const link = (await makeClientLink(email, { force: true }))!;
  expect(await acceptClientLink(link.path.split("#")[1], { name: "Pat Hill", password })).toEqual({});
  return link.path.split("#")[1];
};

beforeEach(() => jar.clear());
afterAll(async () => {
  for (const id of made) await deleteRow("clients", id);
});

describe("client accounts", () => {
  it("open only from the emailed link, once", async () => {
    const email = fresh();
    const link = (await makeClientLink(email))!;
    expect(link.isNew).toBe(true);
    const token = link.path.split("#")[1];
    expect((await signInClient(email, "a long password")).error).toMatch(/don't match/);
    expect((await acceptClientLink(`${clientId(email)}.wrong`, { name: "Pat", password: "a long password" })).error).toMatch(/expired or been used/);
    expect(await acceptClientLink(token, { name: "Pat Hill", password: "a long password" })).toEqual({});
    expect((await acceptClientLink(token, { name: "Thief", password: "another password" })).error).toMatch(/expired or been used/);
    expect((await getRow<ClientRecord>("clients", clientId(email)))!.data.name).toBe("Pat Hill");
  });

  it("won't send a second link straight away, or accept an old one", async () => {
    const email = fresh();
    const link = (await makeClientLink(email))!;
    expect(await makeClientLink(email)).toBeNull();
    await updateRow<ClientRecord>("clients", clientId(email), (c) => ({ ...c, linkExpires: "2020-01-01T00:00:00Z" }));
    expect((await acceptClientLink(link.path.split("#")[1], { name: "Pat", password: "a long password" })).error).toMatch(/expired/);
  });

  it("never store the password or link as typed", async () => {
    const email = fresh();
    const link = (await makeClientLink(email))!;
    const secret = link.path.split(".").at(-1)!;
    expect(JSON.stringify((await getRow("clients", clientId(email)))!.data)).not.toContain(secret);
    await open(email);
    expect(JSON.stringify((await getRow("clients", clientId(email)))!.data)).not.toContain("a long password");
  });

  it("lock after five wrong passwords, even for the right one", async () => {
    const email = fresh();
    await open(email);
    for (let i = 0; i < 5; i++) expect((await signInClient(email, "nope")).error).toMatch(/don't match/);
    expect((await signInClient(email, "a long password")).error).toMatch(/Too many/);
  });

  it("sign out other devices when the password changes", async () => {
    const email = fresh();
    await open(email);
    const id = clientId(email);
    const old = readClientToken(jar.get("avorria_client"))!;
    const client: Client = { id, ...(await getRow<ClientRecord>("clients", id))!.data };
    expect((await changeClientPassword(client, "wrong", "a newer password")).error).toBeTruthy();
    expect(await changeClientPassword(client, "a long password", "a newer password")).toEqual({});
    expect((await getRow<ClientRecord>("clients", id))!.data.sessionVersion).not.toBe(old.v);
  });

  it("can't be used to get into the staff side", () => {
    const token = makeClientToken("c-1", 1);
    expect(readClientToken(token)?.id).toBe("c-1");
    expect(readToken(token)).toBeNull();
    expect(readClientToken(token.replace(/.$/, (c) => (c === "A" ? "B" : "A")))).toBeNull();
  });
});

describe("the garage", () => {
  it("lists each bike once, whether it was saved, booked or has a Passport", () => {
    const passport = { id: "AVP-1", version: 1, createdAt: "", data: { bike: "Trek Domane", type: "road" as const, ownerEmail: "", entries: [] } };
    const jobs = [{ status: "done", bikes: [{ name: "trek domane ", type: "road" }, { name: "Brompton", type: "hybrid-commuter" }] }] as unknown as Job[];
    const bikes = garage({ bikes: [{ id: "b1", name: "Trek Domane", type: "road", label: "Blue" }] }, jobs, [passport]);
    expect(bikes.map((b) => [b.name, b.label, b.passportId, b.savedId])).toEqual([["Brompton", "", undefined, undefined], ["Trek Domane", "Blue", "AVP-1", "b1"]]);
  });
});

describe("field work", () => {
  it("counts off only approved stock parts, and never goes below none", async () => {
    const id = `test-${crypto.randomUUID()}`;
    await insertRow<StockItem>("stock", id, { name: "Chain", code: "", pence: 3000, quantity: 1, lowAt: 1 });
    const part = (status: "approved" | "declined") => ({ id: "p", name: "Chain", reason: "", pence: 3000, status, stockId: id });
    await countOffStock({ parts: [part("declined")] } as unknown as Job);
    expect((await getRow<StockItem>("stock", id))!.data.quantity).toBe(1);
    await countOffStock({ parts: [part("approved"), part("approved")] } as unknown as Job);
    const left = (await getRow<StockItem>("stock", id))!.data;
    expect(left.quantity).toBe(0);
    expect(isLow(left)).toBe(true);
    await deleteRow("stock", id);
  });

  it("spots two visits at once for the same person", () => {
    const booked = { reference: "A", assignedTo: "s1", date: "2027-01-12", time: "10:00", minutes: 60, status: "confirmed" } as Job;
    const next = { reference: "B", assignedTo: "s1", date: "2027-01-12", minutes: 60 };
    expect(clashes([booked], { ...next, time: "10:30" })).toHaveLength(1);
    expect(clashes([booked], { ...next, time: "11:00" })).toHaveLength(0);
    expect(clashes([booked], { ...next, time: "10:30", assignedTo: "s2" })).toHaveLength(0);
  });

  it("counts only approved time off", () => {
    const off = (status: "asked" | "approved") => ({ timeOff: [{ id: "1", from: "2027-01-10", to: "2027-01-12", note: "", status }] });
    expect(isOff(off("approved"), "2027-01-12")).toBe(true);
    expect(isOff(off("approved"), "2027-01-13")).toBe(false);
    expect(isOff(off("asked"), "2027-01-11")).toBe(false);
  });
});

it("spreadsheet downloads can't carry a formula", () => {
  expect(csv([["=HYPERLINK(1)", 'say "hi"', 5]])).toBe('"\'=HYPERLINK(1)","say ""hi""","5"');
});
