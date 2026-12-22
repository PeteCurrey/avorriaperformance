import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  hasFleetPermission,
  resolveUserFleetContext,
  submitFleetServiceRequest,
} from "@/lib/fleet/service";

const serviceRequestSchema = z.object({
  requestType: z.enum([
    "single_inspection",
    "individual_service",
    "grouped_service",
    "recurring_programme",
  ]),
  passportIds: z.array(z.string().min(3)).min(1).max(50),
  serviceSlug: z.string().min(2),
  preferredDate: z.string().min(8),
  locationId: z.string().optional(),
  priorityNotes: z.string().max(400).optional(),
  useContractEntitlement: z.boolean().default(false),
});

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
    !hasFleetPermission(ctx.memberRole, "submit_request")
  ) {
    return NextResponse.json({ error: "Insufficient permissions to submit service requests" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = serviceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid fleet service request" }, { status: 400 });
  }

  const res = submitFleetServiceRequest(db, {
    organisationId: ctx.organisation.id,
    requestedByUserId: session.userId,
    ...parsed.data,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "fleet_service_request_submitted",
    entityType: "fleet_service_request",
    entityId: res.request!.id,
    metadata: { bikeCount: parsed.data.passportIds.length },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ request: res.request }, { status: 201 });
}
