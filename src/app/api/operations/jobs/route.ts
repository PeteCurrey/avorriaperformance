import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  calculateJobFinancials,
  completeJobAndUpdatePassport,
  createJobsFromOrigin,
  recordInspectionOutcome,
  scheduleEngineeringJob,
  submitQualityReview,
  transitionJobStatus,
} from "@/lib/operations/jobs";
import { runAiOperationsAssistant } from "@/lib/operations/ai-ops";
import { InspectionOutcome, JobStatus } from "@/types/domain";

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "admin" && session.role !== "technician")) {
    return NextResponse.json({ error: "Operations or engineer access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const allJobs = db.engineeringJobs ?? [];
  const statusFilter = request.nextUrl.searchParams.get("status");
  const engineerFilter = request.nextUrl.searchParams.get("engineerId");

  let visibleJobs =
    session.role === "admin"
      ? allJobs
      : allJobs.filter((j) => j.assignedEngineerId === session.userId);

  if (statusFilter) visibleJobs = visibleJobs.filter((j) => j.status === statusFilter);
  if (engineerFilter && session.role === "admin") {
    visibleJobs = visibleJobs.filter((j) => j.assignedEngineerId === engineerFilter);
  }

  const financials = visibleJobs.map((j) => ({
    jobId: j.id,
    ...calculateJobFinancials(j),
  }));

  return NextResponse.json({
    jobs: visibleJobs,
    resources: db.workshopResources ?? [],
    engineers: db.users
      .filter((u) => u.role === "technician" || u.role === "admin")
      .map((u) => ({ id: u.id, name: u.name, role: u.role })),
    financialSummary: {
      bookedValuePence: financials.reduce((s, f) => s + f.quotedValuePence, 0),
      authorisedAdditionalPence: financials.reduce((s, f) => s + f.authorisedAdditionalPence, 0),
      collectedAmountPence: financials.reduce((s, f) => s + f.collectedAmountPence, 0),
      outstandingBalancePence: financials.reduce((s, f) => s + f.outstandingBalancePence, 0),
      grossContributionPence: financials.reduce((s, f) => s + f.grossContributionPence, 0),
    },
    aiBriefing: runAiOperationsAssistant(db, {}),
  });
}

const opsPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_job"),
    customerName: z.string().min(2),
    serviceSlug: z.string().min(2),
    bikeLabel: z.string().min(2),
    passportId: z.string().optional(),
    deliveryMode: z.enum(["mobile", "workshop"]).default("mobile"),
    locationAddress: z.string().min(3),
    postcode: z.string().optional(),
  }),
  z.object({
    action: z.literal("schedule"),
    jobId: z.string().min(3),
    engineerId: z.string().min(3),
    resourceId: z.string().optional(),
    scheduledDate: z.string().min(8),
    scheduledWindow: z.string().min(3),
  }),
  z.object({
    action: z.literal("transition"),
    jobId: z.string().min(3),
    toStatus: z.string().min(3),
    reason: z.string().min(3),
  }),
  z.object({
    action: z.literal("record_inspection"),
    jobId: z.string().min(3),
    inspectionId: z.string().min(3),
    outcome: z.enum(["pass", "advisory", "fail", "not_applicable", "not_inspected"]),
    notes: z.string().optional(),
    resolved: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("quality_review"),
    jobId: z.string().min(3),
    decision: z.enum(["approved", "rejected"]),
    comments: z.string().min(3),
  }),
  z.object({
    action: z.literal("complete_job"),
    jobId: z.string().min(3),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "admin" && session.role !== "technician")) {
    return NextResponse.json({ error: "Operations or engineer access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = opsPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid operations request" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const payload = parsed.data;

  if (payload.action === "create_job") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Only operations admin can create standalone jobs" }, { status: 403 });
    }
    const created = createJobsFromOrigin(db, {
      originType: "internal",
      originReference: `INT-${Date.now()}`,
      customerName: payload.customerName,
      deliveryMode: payload.deliveryMode,
      locationAddress: payload.locationAddress,
      postcode: payload.postcode,
      bikes: [
        {
          passportId: payload.passportId,
          bikeLabel: payload.bikeLabel,
          serviceSlug: payload.serviceSlug,
        },
      ],
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ job: created[0] }, { status: 201 });
  }

  if (payload.action === "schedule") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Only operations admin can schedule jobs" }, { status: 403 });
    }
    const res = await scheduleEngineeringJob(db, {
      jobId: payload.jobId,
      engineerId: payload.engineerId,
      resourceId: payload.resourceId,
      scheduledDate: payload.scheduledDate,
      scheduledWindow: payload.scheduledWindow,
      actorId: session.userId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.statusCode });
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "job_scheduled",
      entityType: "engineering_job",
      entityId: payload.jobId,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ job: res.job });
  }

  const job = (db.engineeringJobs ?? []).find((j) => j.id === payload.jobId);
  if (!job) return NextResponse.json({ error: "Engineering job not found" }, { status: 404 });

  if (session.role === "technician" && job.assignedEngineerId !== session.userId) {
    return NextResponse.json({ error: "Access denied: job is not assigned to you" }, { status: 403 });
  }

  if (payload.action === "transition") {
    const res = transitionJobStatus(job, {
      toStatus: payload.toStatus as JobStatus,
      changedBy: session.userId,
      reason: payload.reason,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await writeEcosystemDb(db);
    return NextResponse.json({ job });
  }

  if (payload.action === "record_inspection") {
    const res = recordInspectionOutcome(db, job, {
      inspectionId: payload.inspectionId,
      outcome: payload.outcome as InspectionOutcome,
      notes: payload.notes,
      resolved: payload.resolved,
      engineerId: session.userId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await writeEcosystemDb(db);
    return NextResponse.json({ job });
  }

  if (payload.action === "quality_review") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Independent Quality Reviewer / Admin required" }, { status: 403 });
    }
    const res = submitQualityReview(job, {
      reviewerId: session.userId,
      reviewerName: session.name,
      decision: payload.decision,
      comments: payload.comments,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.statusCode });
    await writeEcosystemDb(db);
    return NextResponse.json({ job });
  }

  if (payload.action === "complete_job") {
    const res = await completeJobAndUpdatePassport(db, job, {
      engineerId: session.userId,
      engineerName: session.name,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "engineering_job_completed",
      entityType: "engineering_job",
      entityId: job.id,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ job });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
