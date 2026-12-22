import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import {
  addServiceEntryToPassport,
  appendAuditLog,
  readEcosystemDb,
  writeEcosystemDb,
} from "@/lib/ecosystem-store";
import { runAiIntelligence } from "@/lib/ai-engine";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "technician" && session.role !== "admin")) {
    return NextResponse.json({ error: "Technician or admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const jobs =
    session.role === "admin"
      ? db.engineerJobs
      : db.engineerJobs.filter((j) => j.technicianId === session.userId);
  return NextResponse.json({ jobs });
}

const updateJobSchema = z.object({
  jobId: z.string().min(2),
  checklistIndex: z.number().int().min(0).optional(),
  addPart: z.object({ part: z.string().min(2), costPence: z.number().int().min(0) }).optional(),
  voiceNotesRaw: z.string().max(2000).optional(),
  recommendations: z.array(z.string()).optional(),
  signOff: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "technician" && session.role !== "admin")) {
    return NextResponse.json({ error: "Technician or admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid job update" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const job = db.engineerJobs.find((j) => j.id === parsed.data.jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (session.role === "technician" && job.technicianId !== session.userId) {
    return NextResponse.json({ error: "Not assigned to this job" }, { status: 403 });
  }
  if (job.status === "completed") {
    return NextResponse.json(
      { error: "Signed service records are immutable and require an auditable correction process." },
      { status: 409 },
    );
  }

  if (typeof parsed.data.checklistIndex === "number" && job.checklist[parsed.data.checklistIndex]) {
    job.checklist[parsed.data.checklistIndex].completed =
      !job.checklist[parsed.data.checklistIndex].completed;
    job.status = "in_progress";
  }

  if (parsed.data.addPart) {
    job.partsUsed.push(parsed.data.addPart);
  }

  if (typeof parsed.data.voiceNotesRaw === "string") {
    job.voiceNotesRaw = parsed.data.voiceNotesRaw;
    const aiReport = runAiIntelligence({
      assistantType: "service-reporting",
      prompt: parsed.data.voiceNotesRaw || "Routine workshop check completed.",
    });
    job.structuredReport = aiReport.summary;
  }

  if (parsed.data.recommendations) {
    job.recommendations = parsed.data.recommendations;
  }

  if (parsed.data.signOff) {
    const now = new Date().toISOString();
    job.status = "completed";
    job.customerSignedOffAt = now;

    if (job.passportId) {
      await addServiceEntryToPassport(db, job.passportId, {
        recordId: `SRV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        date: now.slice(0, 10),
        serviceName: job.serviceName,
        technicianId: session.userId,
        technicianName: session.name,
        technicianCredential: "Avorria Certified Mobile Engineer",
        workCompleted: job.checklist.filter((c) => c.completed).map((c) => c.item),
        partsInstalled: job.partsUsed.map((p) => ({
          part: p.part,
          approvedByCustomer: true,
          costPence: p.costPence,
        })),
        measurements: [{ label: "Workshop Sign-Off", value: "Verified", status: "pass" }],
        recommendations: job.recommendations,
        customerApprovedAt: now,
        signedOff: true,
      });
    }

    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "engineer_job_signed_off",
      entityType: "engineer_job",
      entityId: job.id,
      metadata: { passportId: job.passportId ?? null },
    });
  }

  await writeEcosystemDb(db);
  return NextResponse.json({ job });
}
