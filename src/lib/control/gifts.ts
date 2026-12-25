import crypto from "crypto";
import { AlreadyExistsError, deleteRow, getRow, insertRow, listRows, listRowsBy, updateRow, type Row } from "@/lib/control/store";
import { addDays, today } from "@/lib/control/settings";
import { JobError } from "@/lib/control/jobs";

/**
 * Gift cards hold money, not a named service, so a price change or a different bike never spoils one.
 * The code only exists once the card has been paid for.
 */
export interface Gift {
  status: "pending" | "active" | "stopped" | "refunded";
  code?: string;
  pence: number;
  balance: number;
  /** Shown on the card. Never put in an email. */
  to: string;
  from: string;
  message: string;
  buyer: { name: string; email: string };
  at: string;
  paidAt?: string;
  /** Last day it can be used. */
  until?: string;
  checkout?: { id: string; url: string; pence: number; at: string };
  paid?: { method: string; ref: string; intent?: string };
  refundedPence?: number;
  /** Who made it by hand, if it wasn't bought online. */
  issuedBy?: string;
  uses: Array<{ ref: string; pence: number; at: string }>;
}

export const GIFT_MIN = 2500;
export const GIFT_MAX = 50000;
export const GIFT_MONTHS = 24;

// No letters or numbers that look alike when read off a printed card.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newGiftCode = () => `AV-${[0, 1, 2].map(() => Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join("")).join("-")}`;

export function tidyCode(typed: string): string | null {
  const clean = typed.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^AV(?=.{12}$)/, "");
  return clean.length === 12 ? `AV-${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8)}` : null;
}

export const giftPath = (id: string) => `/gift/${id}`;
export const newGiftId = () => crypto.randomBytes(24).toString("base64url");
export const getGift = async (id: string) => (/^[\w-]{32}$/.test(id) ? ((await getRow<Gift>("gifts", id))?.data ?? null) : null);
export const isUsable = (g: Gift, day = today()) => g.status === "active" && g.balance > 0 && (g.until ?? "") >= day;

function untilFrom(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + GIFT_MONTHS);
  return d.toISOString().slice(0, 10);
}

/** Switches a card on. Safe to run twice: the second time changes nothing. */
export async function activateGift(id: string, paid: NonNullable<Gift["paid"]>): Promise<{ gift: Gift; first: boolean } | null> {
  let first = false;
  const gift = await updateRow<Gift>("gifts", id, (g) => {
    first = g.status === "pending";
    return first ? { ...g, status: "active", code: newGiftCode(), balance: g.pence, paidAt: new Date().toISOString(), until: untilFrom(today()), paid } : g;
  });
  return gift && { gift, first };
}

export async function giftByCode(typed: string): Promise<Row<Gift> | null> {
  const code = tidyCode(typed);
  return code ? ((await listRowsBy<Gift>("gifts", ["code"], code))[0] ?? null) : null;
}

const NO_CARD = "We can't find a gift card with that code. Check it and try again.";

/** Takes money off a card for one visit. Give it back with `returnToGift` if the visit then can't be saved. */
export async function takeFromGift(typed: string, ref: string, wanted: number): Promise<{ id: string; pence: number }> {
  const row = await giftByCode(typed);
  if (!row) throw new JobError(NO_CARD);
  let pence = 0;
  await updateRow<Gift>("gifts", row.id, (g) => {
    if (g.status !== "active") throw new JobError(NO_CARD);
    if ((g.until ?? "") < today()) throw new JobError("That gift card has run out. Send us a message and we'll see what we can do.");
    if (g.uses.some((u) => u.ref === ref)) throw new JobError("That gift card is already on this visit.");
    if (g.balance <= 0) throw new JobError("There's nothing left on that gift card.");
    pence = Math.min(g.balance, wanted);
    return { ...g, balance: g.balance - pence, uses: [...g.uses, { ref, pence, at: new Date().toISOString() }] };
  });
  if (pence <= 0) throw new JobError(NO_CARD);
  return { id: row.id, pence };
}

export const returnToGift = (id: string, ref: string) =>
  updateRow<Gift>("gifts", id, (g) => {
    const back = g.uses.filter((u) => u.ref === ref).reduce((n, u) => n + u.pence, 0);
    return { ...g, balance: g.balance + back, uses: g.uses.filter((u) => u.ref !== ref) };
  });

export async function issueGift(g: Pick<Gift, "pence" | "to" | "from" | "message" | "buyer">, who: string, method: string): Promise<{ id: string; gift: Gift }> {
  const id = newGiftId();
  await insertRow<Gift>("gifts", id, { ...g, status: "pending", balance: 0, at: new Date().toISOString(), issuedBy: who, uses: [] });
  const done = await activateGift(id, { method, ref: `hand:${id}` });
  if (!done) throw new AlreadyExistsError(id);
  return { id, gift: done.gift };
}

/** Cards somebody started buying and never paid for. Stripe closes the payment page after a day. */
export async function clearUnpaidGifts() {
  const before = addDays(today(), -7);
  for (const { id, data } of await listRows<Gift>("gifts")) if (data.status === "pending" && data.at.slice(0, 10) < before) await deleteRow("gifts", id);
}
