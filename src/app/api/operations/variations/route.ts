import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { createJobVariation, decideJobVariation } from "@/lib/operations/jobs";

const variationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request"),
    jobId: z.string().min(3),
    reason: z.string().min(3).max(200),
    description: z.string().min(5).max(500),
    partsPence: z.number().int().min(0),
    labourPence: z.number().int().min(0),
    expiresAt: z.string().optional(),
  }),
  z.object({
    action: z.literal("decide"),
    jobId: z.string().min(3),
    variationId: z.string().min(3),
    decision: z.enum(["approved", "rejected"]),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = variationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid variation request" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const payload = parsed.data;
  const job = (db.engineeringJobs ?? []).find((j) => j.id === payload.jobId);
  if (!job) {
    return NextResponse.json({ error: "Engineering job not found" }, { status: 404 });
  }

  if (payload.action === "request") {
    if (session.role !== "technician" && session.role !== "admin") {
      return NextResponse.json(
        { error: "Only assigned engineers or operations staff can submit variations" },
        { status: 403 },
      );
    }
    const variation = createJobVariation(db, job, payload);
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "job_variation_requested",
      entityType: "engineering_job",
      entityId: job.id,
      metadata: { variationId: variation.id, totalPence: variation.additionalTotalPence },
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ variation, job }, { status: 201 });
  }

  // Customer decision (engineers cannot self-approve customer charges)
  if (session.role === "technician") {
    return NextResponse.json(
      { error: "Engineers cannot approve chargeable additional work on behalf of customers." },
      { status: 403 },
    );
  }

  const res = decideJobVariation(job, {
    variationId: payload.variationId,
    decision: payload.decision,
    customerUserId: session.userId,
  });
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.statusCode });

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: `job_variation_${payload.decision}`,
    entityType: "engineering_job",
    entityId: job.id,
    metadata: { variationId: payload.variationId },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ variation: res.variation, job });
}
