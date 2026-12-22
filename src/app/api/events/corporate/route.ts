import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const corporateEventSchema = z.object({
  organisationName: z.string().trim().min(2).max(140),
  contactName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email(),
  eventCategory: z.string().trim().min(2).max(80),
  estimatedParticipants: z.number().int().min(2).max(500),
  preferredDate: z.string().trim().max(20).optional(),
  requirements: z.string().trim().min(10).max(1500),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = corporateEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid corporate event enquiry" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  db.corporateEventEnquiries = db.corporateEventEnquiries ?? [];
  const enquiry = {
    id: `cev-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    ...parsed.data,
    status: "received" as const,
    createdAt: new Date().toISOString(),
  };
  db.corporateEventEnquiries.push(enquiry);
  await writeEcosystemDb(db);

  return NextResponse.json({ enquiry }, { status: 201 });
}
