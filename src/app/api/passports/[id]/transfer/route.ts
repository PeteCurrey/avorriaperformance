import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const transferActionSchema = z.object({
  action: z.enum(["initiate", "accept", "cancel"]).default("initiate"),
  toEmail: z.string().trim().email().optional(),
  transferId: z.string().optional(),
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

  const body = await request.json();
  const parsed = transferActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transfer request" }, { status: 400 });
  }

  if (parsed.data.action === "initiate") {
    if (passport.ownerId !== session.userId && session.role !== "admin") {
      return NextResponse.json(
        { error: "Only the current owner can initiate an ownership transfer." },
        { status: 403 },
      );
    }
    if (!parsed.data.toEmail) {
      return NextResponse.json({ error: "Recipient email is required" }, { status: 400 });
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
      action: "ownership_transfer_initiated",
      entityType: "passport",
      entityId: id,
      metadata: { toEmail: transfer.toEmail },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ transfer }, { status: 201 });
  }

  if (parsed.data.action === "accept") {
    const transfer = db.ownershipTransfers.find(
      (t) =>
        t.passportId === id &&
        t.status === "pending" &&
        t.toEmail.toLowerCase() === session.email.toLowerCase() &&
        (!parsed.data.transferId || t.id === parsed.data.transferId),
    );
    if (!transfer) {
      return NextResponse.json(
        { error: "No pending ownership transfer found for your email address." },
        { status: 404 },
      );
    }

    const now = new Date().toISOString();
    transfer.status = "accepted";

    passport.ownershipHistory = passport.ownershipHistory ?? [
      { ownerLabel: passport.ownerReference, acquiredAt: "2026-01-01T00:00:00Z" },
    ];
    const lastEntry = passport.ownershipHistory[passport.ownershipHistory.length - 1];
    if (lastEntry && !lastEntry.transferredAt) {
      lastEntry.transferredAt = now;
    }
    passport.ownershipHistory.push({
      ownerLabel: session.name,
      acquiredAt: now,
    });

    passport.ownerId = session.userId;
    passport.ownerReference = `Registered Owner (${session.name})`;

    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "ownership_transfer_accepted",
      entityType: "passport",
      entityId: id,
      metadata: { transferId: transfer.id },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ transfer, passport });
  }

  return NextResponse.json({ error: "Unsupported transfer action" }, { status: 400 });
}
