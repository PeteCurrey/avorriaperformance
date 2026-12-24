import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hashPassword, sessionSecret, verifyPassword } from "@/lib/auth";
import { isDemoMode } from "@/lib/runtime-mode";
import { ALL_PERMISSIONS, ROLES, type Permission, type StaffRole } from "@/lib/control/permissions";
import { AlreadyExistsError, getRow, insertRow, listRows, updateRow } from "@/lib/control/store";

export interface StaffRecord {
  name: string;
  email: string;
  role: StaffRole;
  permissions: Permission[];
  active: boolean;
  passwordHash?: string;
  /** Goes up when a password, role or access changes, which signs out every open session. */
  sessionVersion: number;
  inviteHash?: string;
  inviteExpires?: string;
  failedLogins?: number;
  lockedUntil?: string;
  lastLoginAt?: string;
  timeOff?: TimeOff[];
}

export interface TimeOff {
  id: string;
  from: string;
  to: string;
  note: string;
  status: "asked" | "approved" | "declined";
}

export const isOff = (s: Pick<StaffRecord, "timeOff">, date: string) =>
  (s.timeOff ?? []).some((t) => t.status === "approved" && t.from <= date && date <= t.to);

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  permissions: Permission[];
}

const COOKIE = "avorria_staff";
const HOURS = 12;
export const MIN_PASSWORD = 12;

export const sha = (value: string) => crypto.createHash("sha256").update(value).digest("hex");
const sign = (body: string) => crypto.createHmac("sha256", sessionSecret()).update(`staff:${body}`).digest("base64url");

export function safeEqual(a: string, b: string) {
  return crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
}

export const permissionsOf = (s: Pick<StaffRecord, "role" | "permissions">): Permission[] =>
  s.role === "owner" ? ALL_PERMISSIONS : s.permissions;

export const can = (staff: Staff, permission: Permission) => staff.permissions.includes(permission);

function makeToken(id: string, version: number) {
  const body = Buffer.from(JSON.stringify({ id, v: version, exp: Date.now() + HOURS * 3_600_000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readToken(token: string | undefined): { id: string; v: number } | null {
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
  (await cookies()).set(COOKIE, makeToken(id, version), {
    httpOnly: true,
    secure: !isDemoMode(),
    sameSite: "lax",
    path: "/",
    maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Local demo builds get three staff to try. They can't exist on a hosted site. */
async function seedDemoStaff() {
  if (!isDemoMode() || (await listRows("staff", 1)).length) return;
  const people: Array<[string, string, StaffRole]> = [
    ["staff-owner", "Demo Owner", "owner"],
    ["staff-manager", "Demo Manager", "manager"],
    ["staff-tech", "Demo Technician", "technician"],
  ];
  for (const [id, name, role] of people) {
    const record: StaffRecord = {
      name,
      email: `${role}@demo.test`,
      role,
      permissions: ROLES[role].permissions,
      active: true,
      passwordHash: hashPassword("AvorriaDemo2026!"),
      sessionVersion: 1,
    };
    await insertRow("staff", id, record).catch((e) => {
      if (!(e instanceof AlreadyExistsError)) throw e;
    });
  }
}

/** Checked against the database on every request, so removing someone takes effect at once. */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = readToken(token);
  if (!session) return null;
  const row = await getRow<StaffRecord>("staff", session.id);
  if (!row?.data.active || row.data.sessionVersion !== session.v) return null;
  const { name, email, role } = row.data;
  return { id: row.id, name, email, role, permissions: permissionsOf(row.data) };
});

/** Someone who only does visits works from /engineer. Everyone else starts in /admin. */
export const homeFor = (staff: Staff) => (staff.permissions.some((p) => p !== "jobs_own") || !staff.permissions.length ? "/admin" : "/engineer");

/** For pages: sends people to sign in, or back to the start if they lack the permission. */
export async function requireStaff(...anyOf: Permission[]): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/login?as=admin");
  if (anyOf.length && !anyOf.some((p) => can(staff, p))) redirect(`${homeFor(staff)}?denied=1`);
  return staff;
}

const DUMMY_HASH = hashPassword(crypto.randomBytes(12).toString("hex"));

export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  await seedDemoStaff();
  const wrong = "That email and password don't match.";
  const row = (await listRows<StaffRecord>("staff")).find((r) => r.data.email === email.trim().toLowerCase());
  if (!row?.data.active || !row.data.passwordHash) {
    verifyPassword(password, DUMMY_HASH); // Takes the same time, so it doesn't reveal who has an account.
    return { error: wrong };
  }
  if (row.data.lockedUntil && row.data.lockedUntil > new Date().toISOString()) {
    return { error: "Too many wrong tries. Wait 15 minutes, then try again." };
  }
  if (!verifyPassword(password, row.data.passwordHash)) {
    await updateRow<StaffRecord>("staff", row.id, (s) => {
      const failedLogins = (s.failedLogins ?? 0) + 1;
      return failedLogins >= 5
        ? { ...s, failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60_000).toISOString() }
        : { ...s, failedLogins };
    });
    return { error: wrong };
  }
  await updateRow<StaffRecord>("staff", row.id, (s) => ({ ...s, failedLogins: 0, lockedUntil: undefined, lastLoginAt: new Date().toISOString() }));
  await startSession(row.id, row.data.sessionVersion);
  return {};
}

export async function needsFirstOwner(): Promise<boolean> {
  await seedDemoStaff();
  return !(await listRows<StaffRecord>("staff")).some((r) => r.data.role === "owner" && r.data.active && r.data.passwordHash);
}

/** Creates the first owner. Needs the setup code from the hosting settings, and works once. */
export async function createFirstOwner(input: { code: string; name: string; email: string; password: string }): Promise<{ error?: string }> {
  const expected = process.env.AVORRIA_ADMIN_SETUP_CODE ?? "";
  if (expected.length < 12) return { error: "Set AVORRIA_ADMIN_SETUP_CODE (12 characters or more) in your hosting settings first." };
  if (!safeEqual(input.code.trim(), expected)) return { error: "That setup code isn't right." };
  if (!(await needsFirstOwner())) return { error: "An owner already exists. Sign in instead." };
  const record: StaffRecord = {
    name: input.name,
    email: input.email.toLowerCase(),
    role: "owner",
    permissions: ALL_PERMISSIONS,
    active: true,
    passwordHash: hashPassword(input.password),
    sessionVersion: 1,
  };
  try {
    // A fixed id means two people racing through setup can't both become owner.
    await insertRow("staff", "staff-first-owner", record);
  } catch (error) {
    if (error instanceof AlreadyExistsError) return { error: "An owner already exists. Sign in instead." };
    throw error;
  }
  await startSession("staff-first-owner", 1);
  return {};
}

/** A one-time link for setting a password. Only its fingerprint is stored. */
export async function makeInvite(id: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("base64url");
  await updateRow<StaffRecord>("staff", id, (s) => ({
    ...s,
    inviteHash: sha(token),
    inviteExpires: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  }));
  return token;
}

export async function acceptInvite(token: string, password: string): Promise<{ error?: string }> {
  const hash = sha(token);
  const row = (await listRows<StaffRecord>("staff")).find((r) => r.data.inviteHash === hash);
  if (!row?.data.active || !row.data.inviteExpires || row.data.inviteExpires < new Date().toISOString()) {
    return { error: "This link has expired or been used. Ask the owner for a new one." };
  }
  let used = false;
  const saved = await updateRow<StaffRecord>("staff", row.id, (s) => {
    used = s.inviteHash === hash;
    return used
      ? { ...s, passwordHash: hashPassword(password), inviteHash: undefined, inviteExpires: undefined, failedLogins: 0, lockedUntil: undefined, sessionVersion: s.sessionVersion + 1 }
      : s;
  });
  if (!used || !saved) return { error: "This link has expired or been used. Ask the owner for a new one." };
  await startSession(row.id, saved.sessionVersion);
  return {};
}

/** Signs out every other device, and keeps this one signed in. */
export async function changeStaffPassword(id: string, current: string, next: string): Promise<{ error?: string }> {
  const row = await getRow<StaffRecord>("staff", id);
  if (!row?.data.passwordHash || !verifyPassword(current, row.data.passwordHash)) return { error: "Your current password isn't right." };
  const saved = await updateRow<StaffRecord>("staff", id, (s) => ({ ...s, passwordHash: hashPassword(next), sessionVersion: s.sessionVersion + 1 }));
  if (saved) await startSession(id, saved.sessionVersion);
  return {};
}

export async function logActivity(who: string, what: string) {
  try {
    await insertRow("audit", crypto.randomUUID(), { who, what, at: new Date().toISOString() });
  } catch {
    console.error("Activity log write failed");
  }
}
