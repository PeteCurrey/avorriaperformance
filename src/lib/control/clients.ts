import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hashPassword, sessionSecret, verifyPassword } from "@/lib/auth";
import { isDemoMode } from "@/lib/runtime-mode";
import { jobsForEmail, type Job, type PassportRecord } from "@/lib/control/jobs";
import { safeEqual, sha } from "@/lib/control/staff";
import { AlreadyExistsError, getRow, insertRow, updateRow, type Row } from "@/lib/control/store";
import type { BicycleType } from "@/types/domain";

export interface SavedBike {
  id: string;
  name: string;
  type: BicycleType;
  /** Colour, frame number or a business's own asset tag. */
  label: string;
}

export interface Message {
  at: string;
  from: "client" | "team";
  who: string;
  text: string;
}

export interface ClientRecord {
  name: string;
  email: string;
  phone: string;
  /** Set for businesses, clubs and fleets. */
  company: string;
  address: string;
  postcode: string;
  place: "home" | "workplace" | "other";
  bikes: SavedBike[];
  messages: Message[];
  clientReadAt?: string;
  teamReadAt?: string;
  passwordHash?: string;
  sessionVersion: number;
  linkHash?: string;
  linkExpires?: string;
  linkSentAt?: string;
  failedLogins?: number;
  lockedUntil?: string;
  lastLoginAt?: string;
}

export interface Client extends ClientRecord {
  id: string;
}

const COOKIE = "avorria_client";
const DAYS = 30;
export const MIN_CLIENT_PASSWORD = 10;

const now = () => new Date().toISOString();
const tidy = (email: string) => email.trim().toLowerCase();

/** The id comes from the email, so one address can only ever have one account. */
export const clientId = (email: string) => `c-${sha(tidy(email)).slice(0, 40)}`;

const sign = (body: string) => crypto.createHmac("sha256", sessionSecret()).update(`client:${body}`).digest("base64url");

export function makeClientToken(id: string, version: number) {
  const body = Buffer.from(JSON.stringify({ id, v: version, exp: Date.now() + DAYS * 86_400_000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readClientToken(token: string | undefined): { id: string; v: number } | null {
  const [body, signature] = (token ?? "").split(".");
  if (!body || !signature || !safeEqual(signature, sign(body))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return Date.now() < parsed.exp ? parsed : null;
  } catch {
    return null;
  }
}

async function startSession(id: string, version: number) {
  (await cookies()).set(COOKIE, makeClientToken(id, version), { httpOnly: true, secure: !isDemoMode(), sameSite: "lax", path: "/", maxAge: DAYS * 86_400 });
}

export async function endClientSession() {
  (await cookies()).delete(COOKIE);
}

const blank = (email: string): ClientRecord => ({ name: "", email: tidy(email), phone: "", company: "", address: "", postcode: "", place: "home", bikes: [], messages: [], sessionVersion: 1 });

/** Local demo builds get one client to try. It can't exist on a hosted site. */
async function seedDemoClient() {
  if (!isDemoMode()) return;
  const record = { ...blank("client@demo.test"), name: "Demo Client", passwordHash: hashPassword("AvorriaDemo2026!") };
  await insertRow("clients", clientId(record.email), record).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
}

export const currentClient = cache(async (): Promise<Client | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = readClientToken(token);
  if (!session) return null;
  const row = await getRow<ClientRecord>("clients", session.id);
  if (!row?.data.passwordHash || row.data.sessionVersion !== session.v) return null;
  return { id: row.id, ...row.data };
});

export async function requireClient(): Promise<Client> {
  const client = await currentClient();
  if (!client) redirect("/login?as=client");
  return client;
}

const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString("hex"));

export async function signInClient(email: string, password: string): Promise<{ error?: string }> {
  await seedDemoClient();
  const wrong = "That email and password don't match.";
  const row = await getRow<ClientRecord>("clients", clientId(email));
  if (!row?.data.passwordHash) {
    verifyPassword(password, DUMMY_HASH); // Takes the same time, so it doesn't reveal who has an account.
    return { error: wrong };
  }
  if (row.data.lockedUntil && row.data.lockedUntil > now()) return { error: "Too many wrong tries. Wait 15 minutes, then try again." };
  if (!verifyPassword(password, row.data.passwordHash)) {
    await updateRow<ClientRecord>("clients", row.id, (c) => {
      const failedLogins = (c.failedLogins ?? 0) + 1;
      return failedLogins >= 5 ? { ...c, failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60_000).toISOString() } : { ...c, failedLogins };
    });
    return { error: wrong };
  }
  await updateRow<ClientRecord>("clients", row.id, (c) => ({ ...c, failedLogins: 0, lockedUntil: undefined, lastLoginAt: now() }));
  await startSession(row.id, row.data.sessionVersion);
  return {};
}

/**
 * A one-time link for opening an account or choosing a new password. Following it proves the email is
 * theirs, which is why an account can safely show every visit booked with that address.
 * Returns null if one was sent in the last two minutes.
 */
export async function makeClientLink(email: string, { force = false } = {}): Promise<{ path: string; isNew: boolean } | null> {
  const id = clientId(email);
  await insertRow<ClientRecord>("clients", id, blank(email)).catch((e) => {
    if (!(e instanceof AlreadyExistsError)) throw e;
  });
  const token = crypto.randomBytes(32).toString("base64url");
  let sent = false;
  const saved = await updateRow<ClientRecord>("clients", id, (c) => {
    sent = force || !c.linkSentAt || c.linkSentAt < new Date(Date.now() - 120_000).toISOString();
    return sent ? { ...c, linkHash: sha(token), linkSentAt: now(), linkExpires: new Date(Date.now() + 86_400_000).toISOString() } : c;
  });
  if (!sent || !saved) return null;
  const isNew = !saved.passwordHash;
  return { path: `/login/password${isNew ? "?new=1" : ""}#${id}.${token}`, isNew };
}

export async function acceptClientLink(link: string, input: { name?: string; password: string }): Promise<{ error?: string }> {
  const expired = { error: "This link has expired or been used. Ask for a new one from the sign-in page." };
  const dot = link.indexOf(".");
  const id = link.slice(0, dot);
  const hash = sha(link.slice(dot + 1));
  const row = dot > 0 ? await getRow<ClientRecord>("clients", id) : null;
  const good = (c: ClientRecord) => c.linkHash === hash && Boolean(c.linkExpires && c.linkExpires > now());
  if (!row || !good(row.data)) return expired;
  if (!row.data.name && !input.name) return { error: "Enter your name." };

  // Fill in what they've already told us when booking.
  const last: Job | undefined = (await jobsForEmail(row.data.email).catch(() => []))[0];
  let used = false;
  const saved = await updateRow<ClientRecord>("clients", id, (c) => {
    used = good(c);
    if (!used) return c;
    return {
      ...c,
      name: c.name || input.name!,
      phone: c.phone || last?.customer.phone || "",
      address: c.address || last?.address || "",
      postcode: c.postcode || last?.postcode || "",
      passwordHash: hashPassword(input.password),
      linkHash: undefined,
      linkExpires: undefined,
      failedLogins: 0,
      lockedUntil: undefined,
      lastLoginAt: now(),
      sessionVersion: c.sessionVersion + 1,
    };
  });
  if (!used || !saved) return expired;
  await startSession(id, saved.sessionVersion);
  return {};
}

export async function changeClientPassword(client: Client, current: string, next: string): Promise<{ error?: string }> {
  if (!client.passwordHash || !verifyPassword(current, client.passwordHash)) return { error: "Your current password isn't right." };
  const saved = await updateRow<ClientRecord>("clients", client.id, (c) => ({ ...c, passwordHash: hashPassword(next), sessionVersion: c.sessionVersion + 1 }));
  if (saved) await startSession(client.id, saved.sessionVersion);
  return {};
}

export const checkClientPassword = (client: Client, password: string) => Boolean(client.passwordHash && verifyPassword(password, client.passwordHash));

export const addMessage = (id: string, from: Message["from"], who: string, text: string) =>
  updateRow<ClientRecord>("clients", id, (c) => ({
    ...c,
    messages: [...c.messages, { at: now(), from, who, text }].slice(-300),
    ...(from === "client" ? { clientReadAt: now() } : { teamReadAt: now() }),
  }));

const unread = (c: ClientRecord, from: Message["from"], since?: string) => c.messages.filter((m) => m.from === from && m.at > (since ?? "")).length;
export const unreadForClient = (c: ClientRecord) => unread(c, "team", c.clientReadAt);
export const unreadForTeam = (c: ClientRecord) => unread(c, "client", c.teamReadAt);

export interface GarageBike {
  key: string;
  name: string;
  type: BicycleType;
  label: string;
  savedId?: string;
  passportId?: string;
  passport?: PassportRecord;
  /** They have more than one saved bike of this model, so a name alone doesn't say which. */
  twin?: boolean;
}

const sameModel = (a: { name: string; type: string }, b: { name: string; type: string }) => a.type === b.type && a.name.trim().toLowerCase() === b.name.trim().toLowerCase();

/** Whether a bike on a visit is this one. By id if it has one, or by name when that can only mean one bike. */
export const isBike = (bike: Pick<GarageBike, "name" | "type" | "savedId" | "twin">, booked: { name: string; type: string; bikeId?: string }) =>
  booked.bikeId ? booked.bikeId === bike.savedId : !bike.twin && sameModel(bike, booked);

/** Bikes they've saved, bikes with a Passport, and bikes from past bookings, each listed once. */
export function garage(client: Pick<ClientRecord, "bikes">, jobs: Job[], passports: Row<PassportRecord>[]): GarageBike[] {
  const booked = ({ data: p }: Row<PassportRecord>) => ({ name: p.bike, type: p.type, bikeId: p.bikeId });
  const taken = new Set<string>();
  const bikes: GarageBike[] = client.bikes.map((b) => {
    const bike: GarageBike = { key: b.id, name: b.name, type: b.type, label: b.label, savedId: b.id, twin: client.bikes.some((x) => x.id !== b.id && sameModel(x, b)) || undefined };
    // One with this bike's own id first, then an older one from before bikes had ids.
    const passport = passports.find((p) => p.data.bikeId === b.id) ?? passports.find((p) => !p.data.bikeId && isBike(bike, booked(p)));
    if (!passport) return bike;
    taken.add(passport.id);
    return { ...bike, passportId: passport.id, passport: passport.data };
  });
  for (const p of passports) if (!taken.has(p.id)) bikes.push({ key: p.id, name: p.data.bike, type: p.data.type, label: "", passportId: p.id, passport: p.data });
  for (const b of jobs.filter((j) => j.status !== "cancelled").flatMap((j) => j.bikes)) {
    if (!bikes.some((x) => sameModel(x, b))) bikes.push({ key: `${b.type}:${b.name.trim().toLowerCase()}`, name: b.name, type: b.type, label: "" });
  }
  return bikes.sort((a, b) => a.name.localeCompare(b.name) || a.label.localeCompare(b.label, "en", { numeric: true }));
}
