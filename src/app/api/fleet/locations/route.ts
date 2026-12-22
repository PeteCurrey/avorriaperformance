import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  getLocationCoverageInfo,
  hasFleetPermission,
  resolveUserFleetContext,
  transferFleetAssetLocation,
} from "@/lib/fleet/service";

const locationActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_location"),
    name: z.string().trim().min(2).max(100),
    address: z.string().trim().min(4).max(200),
    postcode: z.string().trim().min(4).max(12),
    primaryContact: z.string().trim().max(100).optional(),
    operatingNotes: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("transfer_asset"),
    passportId: z.string().min(3),
    toLocationId: z.string().min(3),
    notes: z.string().trim().max(240).optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role);
  if (
    !ctx.organisation ||
    !ctx.memberRole ||
    !hasFleetPermission(ctx.memberRole, "manage_locations")
  ) {
    return NextResponse.json({ error: "Insufficient permissions for location management" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = locationActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid location request" }, { status: 400 });
  }

  const payload = parsed.data;
  const orgId = ctx.organisation.id;

  if (payload.action === "create_location") {
    const coverage = getLocationCoverageInfo(payload.postcode);
    const location = {
      id: `loc-${crypto.randomBytes(3).toString("hex")}`,
      organisationId: orgId,
      name: payload.name,
      address: payload.address,
      postcode: payload.postcode.toUpperCase(),
      primaryContact: payload.primaryContact,
      operatingNotes: payload.operatingNotes,
    };
    db.fleetLocations = db.fleetLocations ?? [];
    db.fleetLocations.push(location);

    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "fleet_location_created",
      entityType: "fleet_location",
      entityId: location.id,
    });
    await writeEcosystemDb(db);

    return NextResponse.json({ location, coverage }, { status: 201 });
  }

  const res = transferFleetAssetLocation(db, {
    organisationId: orgId,
    passportId: payload.passportId,
    toLocationId: payload.toLocationId,
    movedByUserId: session.userId,
    notes: payload.notes,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "fleet_asset_transferred_location",
    entityType: "passport",
    entityId: payload.passportId,
    metadata: { toLocationId: payload.toLocationId },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ ok: true, location: res.location });
}
