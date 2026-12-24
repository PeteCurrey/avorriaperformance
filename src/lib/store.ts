import crypto from "crypto";
import {
  BookingRecord,
  BookingRequestInput,
  CommercialEnquiryInput,
  CommercialEnquiryRecord,
} from "@/types/domain";
import { TERMS_VERSION } from "@/data/terms";
import { calculateBookingQuote, normalisePostcode } from "@/lib/booking-calculator";
import { newVisitKey } from "@/lib/control/jobs";
import { saveIntake } from "@/lib/intake";

export async function createBookingRecord(
  input: BookingRequestInput,
  source: NonNullable<BookingRecord["source"]> = "website",
  { joined = false, po }: { joined?: boolean; po?: string } = {},
): Promise<BookingRecord> {
  const quote = calculateBookingQuote(input.postcode, input.bikes, { waiveVisitCharges: joined });
  const reference = `AV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const record: BookingRecord = {
    reference,
    visitKey: newVisitKey(),
    source,
    ...(joined ? { joined } : {}),
    ...(po ? { po } : {}),
    createdAt: new Date().toISOString(),
    status: "pending_dispatch_review",
    zone: quote.zone,
    areaName: quote.areaName,
    estimatedSubtotalPence: quote.subtotalPence,
    termsVersion: TERMS_VERSION,
    callOutPence: quote.callOutPence,
    travelFeePence: quote.travelFeePence,
    estimatedTotalPence: quote.totalPence,
    estimatedDurationMinutes: quote.estimatedDurationMinutes,
    paymentStatus: "not_charged_prelaunch",
    payload: {
      ...input,
      postcode: normalisePostcode(input.postcode),
    },
  };

  return record;
}

export async function createCommercialEnquiryRecord(
  input: CommercialEnquiryInput,
): Promise<CommercialEnquiryRecord> {
  const reference = `AV-COM-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const record: CommercialEnquiryRecord = {
    reference,
    createdAt: new Date().toISOString(),
    status: "received",
    payload: input,
  };

  await saveIntake("enquiry", reference, record);
  return record;
}
