import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import {
  appendAuditLog,
  readEcosystemDb,
  sanitizePassportForPublic,
  writeEcosystemDb,
} from "@/lib/ecosystem-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await getCurrentSession();
  const db = await readEcosystemDb();
  const passport = db.passports.find((p) => p.passportId === id);

  if (!passport) {
    return NextResponse.json({ error: "Bike Passport not found" }, { status: 404 });
  }

  const isPrivileged =
    session &&
    (session.userId === passport.ownerId ||
      session.role === "technician" ||
      session.role === "admin");

  if (!isPrivileged) {
    if (!passport.publicShareEnabled) {
      return NextResponse.json({ error: "This Bike Passport is private" }, { status: 403 });
    }
    return NextResponse.json({
      visibility: "public_redacted",
      passport: sanitizePassportForPublic(passport),
    });
  }

  return NextResponse.json({
    visibility: "authenticated_full",
    passport,
  });
}

const transferSchema = z.object({
  toEmail: z.string().trim().email(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const passport = db.passports.find((p) => p.passportId === id);
  if (!passport) {
    return NextResponse.json({ error: "Passport not found" }, { status: 404 });
  }
  if (passport.ownerId !== session.userId && session.role !== "admin") {
    return NextResponse.json({ error: "Only the registered owner can initiate transfer" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid recipient email" }, { status: 400 });
  }

  const transfer = {
    id: `trf-${crypto.randomBytes(4).toString("hex")}`,
    passportId: id,
    fromOwnerId: passport.ownerId,
    toEmail: parsed.data.toEmail.toLowerCase(),
    status: "pending" as const,
    createdAt: new Date().toISOString(),
  };

  db.ownershipTransfers.push(transfer);
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "ownership_transfer_requested",
    entityType: "passport",
    entityId: id,
    metadata: { toEmail: transfer.toEmail },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ transfer }, { status: 201 });
}
