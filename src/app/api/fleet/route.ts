import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  hasFleetPermission,
  pushFleetNotification,
  resolveUserFleetContext,
  sanitizeOrganisationForCustomer,
  updateFleetAssetStatus,
} from "@/lib/fleet/service";

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const requestedOrgId = request.nextUrl.searchParams.get("orgId") ?? undefined;
  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role, requestedOrgId);

  if (!ctx.organisation || !ctx.memberRole || !hasFleetPermission(ctx.memberRole, "view")) {
    return NextResponse.json({ error: "Fleet organisation access required" }, { status: 403 });
  }

  const orgId = ctx.organisation.id;
  const bikes = db.passports.filter((p) => p.fleetOrganisationId === orgId);
  const defects = db.fleetDefects.filter((d) => d.fleetOrganisationId === orgId);
  const locations = (db.fleetLocations ?? []).filter((l) => l.organisationId === orgId);
  const contracts = (db.fleetContracts ?? []).filter((c) => c.organisationId === orgId);
  const requests = (db.fleetServiceRequests ?? []).filter((r) => r.organisationId === orgId);
  const members = (db.organisationMembers ?? []).filter((m) => m.organisationId === orgId);
  const notifications = (db.fleetNotifications ?? []).filter((n) => n.organisationId === orgId);

  return NextResponse.json({
    fleet:
      session.role === "admin"
        ? ctx.organisation
        : sanitizeOrganisationForCustomer(ctx.organisation),
    memberRole: ctx.memberRole,
    bikes,
    defects,
    locations,
    contracts,
    requests,
    members,
    notifications,
    metrics: {
      totalBikes: bikes.length,
      optimalCount: bikes.filter((b) => b.maintenanceStatus === "optimal").length,
      attentionCount: bikes.filter((b) => b.maintenanceStatus !== "optimal").length,
      outOfServiceCount: bikes.filter((b) => b.fleetStatus === "out_of_service").length,
      openDefects: defects.filter((d) => d.status !== "resolved").length,
      totalDowntimeHours: defects.reduce((sum, d) => sum + d.downtimeHours, 0),
    },
  });
}

const fleetPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("report_defect"),
    passportId: z.string().min(3),
    severity: z.enum(["low", "medium", "critical_grounded"]),
    description: z.string().trim().min(5).max(500),
    downtimeHours: z.number().int().min(0).max(500).default(0),
  }),
  z.object({
    action: z.literal("update_asset_status"),
    passportId: z.string().min(3),
    fleetStatus: z.enum([
      "active",
      "available",
      "in_use",
      "under_maintenance",
      "awaiting_parts",
      "out_of_service",
      "retired",
      "sold_transferred",
    ]),
  }),
  z.object({
    action: z.literal("add_member"),
    userEmail: z.string().trim().email(),
    userName: z.string().trim().min(2).max(120),
    role: z.enum(["owner", "fleet_manager", "operations_manager", "read_only"]),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role);
  if (!ctx.organisation || !ctx.memberRole) {
    return NextResponse.json({ error: "Fleet organisation access required" }, { status: 403 });
  }

  const body = await request.json();
  // Backward compatibility if payload omits action (defaults to report_defect)
  const normalizedBody = body.action ? body : { action: "report_defect", ...body };
  const parsed = fleetPostSchema.safeParse(normalizedBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid fleet request" }, { status: 400 });
  }

  const payload = parsed.data;
  const orgId = ctx.organisation.id;

  if (payload.action === "update_asset_status") {
    if (!hasFleetPermission(ctx.memberRole, "manage_assets")) {
      return NextResponse.json({ error: "Insufficient role to update asset status" }, { status: 403 });
    }
    const res = updateFleetAssetStatus(db, {
      organisationId: orgId,
      passportId: payload.passportId,
      fleetStatus: payload.fleetStatus,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 404 });
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "fleet_asset_status_updated",
      entityType: "passport",
      entityId: payload.passportId,
      metadata: { fleetStatus: payload.fleetStatus },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ bike: res.bike });
  }

  if (payload.action === "add_member") {
    if (!hasFleetPermission(ctx.memberRole, "manage_users")) {
      return NextResponse.json(
        { error: "Only Organisation Owners or AVORRIA Admins can manage organisation users" },
        { status: 403 },
      );
    }
    const targetUser = db.users.find(
      (u) => u.email.toLowerCase() === payload.userEmail.toLowerCase(),
    );
    db.organisationMembers = db.organisationMembers ?? [];
    const member = {
      id: `om-${crypto.randomBytes(3).toString("hex")}`,
      organisationId: orgId,
      userId: targetUser?.id ?? `pending-${crypto.randomBytes(3).toString("hex")}`,
      userEmail: payload.userEmail.toLowerCase(),
      userName: payload.userName,
      role: payload.role,
      createdAt: new Date().toISOString(),
    };
    db.organisationMembers.push(member);
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "organisation_member_added",
      entityType: "organisation",
      entityId: orgId,
      metadata: { email: member.userEmail, role: member.role },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ member }, { status: 201 });
  }

  // report_defect
  if (!hasFleetPermission(ctx.memberRole, "submit_request")) {
    return NextResponse.json({ error: "Insufficient role to report defects" }, { status: 403 });
  }
  const bike = db.passports.find(
    (p) => p.passportId === payload.passportId && p.fleetOrganisationId === orgId,
  );
  if (!bike) {
    return NextResponse.json({ error: "Fleet asset not found in your organisation" }, { status: 404 });
  }

  const defect = {
    id: `def-${crypto.randomBytes(4).toString("hex")}`,
    fleetOrganisationId: orgId,
    passportId: bike.passportId,
    reportedByUserId: session.userId,
    severity: payload.severity,
    description: payload.description,
    downtimeHours: payload.downtimeHours,
    status: "open" as const,
    createdAt: new Date().toISOString(),
  };

  if (payload.severity === "critical_grounded") {
    bike.maintenanceStatus = "attention_required";
    bike.fleetStatus = "out_of_service";
    pushFleetNotification(
      db,
      orgId,
      "critical_defect",
      `Critical defect on ${bike.fleetAssetCode ?? bike.passportId}: asset grounded.`,
    );
  }

  db.fleetDefects.unshift(defect);
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "fleet_defect_reported",
    entityType: "fleet_defect",
    entityId: defect.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ defect }, { status: 201 });
}
