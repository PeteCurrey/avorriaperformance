import { promises as fs } from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import {
  BookingRecord,
  BookingRequestInput,
  CommercialEnquiryInput,
  CommercialEnquiryRecord,
} from "@/types/domain";
import { calculateBookingQuote, normalisePostcode } from "@/lib/booking-calculator";

const RUNTIME_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "avorria-runtime")
  : path.join(process.cwd(), "data", "runtime");
const BOOKINGS_FILE = path.join(RUNTIME_DIR, "bookings.json");
const ENQUIRIES_FILE = path.join(RUNTIME_DIR, "enquiries.json");

async function ensureDir() {
  await fs.mkdir(RUNTIME_DIR, { recursive: true });
}

async function readJsonArray<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export async function createBookingRecord(
  input: BookingRequestInput,
): Promise<BookingRecord> {
  await ensureDir();
  const quote = calculateBookingQuote(input.postcode, input.bikes);
  const reference = `AV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const record: BookingRecord = {
    reference,
    createdAt: new Date().toISOString(),
    status: "pending_dispatch_review",
    zone: quote.zone,
    areaName: quote.areaName,
    estimatedSubtotalPence: quote.subtotalPence,
    travelFeePence: quote.travelFeePence,
    estimatedTotalPence: quote.totalPence,
    estimatedDurationMinutes: quote.estimatedDurationMinutes,
    paymentStatus: "not_charged_prelaunch",
    payload: {
      ...input,
      postcode: normalisePostcode(input.postcode),
    },
  };

  const existing = await readJsonArray<BookingRecord>(BOOKINGS_FILE);
  existing.push(record);
  await fs.writeFile(BOOKINGS_FILE, JSON.stringify(existing, null, 2), "utf8");
  return record;
}

export async function createCommercialEnquiryRecord(
  input: CommercialEnquiryInput,
): Promise<CommercialEnquiryRecord> {
  await ensureDir();
  const reference = `AV-COM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const record: CommercialEnquiryRecord = {
    reference,
    createdAt: new Date().toISOString(),
    status: "received",
    payload: input,
  };

  const existing = await readJsonArray<CommercialEnquiryRecord>(ENQUIRIES_FILE);
  existing.push(record);
  await fs.writeFile(ENQUIRIES_FILE, JSON.stringify(existing, null, 2), "utf8");
  return record;
}
