import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { EngineeringJob } from "@/types/domain";

export interface AiOperationsBriefing {
  jobReference?: string;
  suggestions: string[];
  riskFlags: string[];
  draftCustomerExplanation?: string;
  disclaimer: string;
}

/**
 * AI Operations Assistant:
 * Strictly advisory for authorised engineers and operations staff.
 * NEVER marks inspections as passed, signs off work, approves charges, or closes jobs.
 */
export function runAiOperationsAssistant(
  db: EcosystemDatabase,
  params: {
    jobId?: string;
  },
): AiOperationsBriefing {
  const jobs = db.engineeringJobs ?? [];

  if (params.jobId) {
    const job: EngineeringJob | undefined = jobs.find((j) => j.id === params.jobId);
    if (!job) {
      return {
        suggestions: ["Requested job not found."],
        riskFlags: [],
        disclaimer: "AI Operations Assistant provides advisory suggestions only.",
      };
    }

    const passport = job.passportId
      ? db.passports.find((p) => p.passportId === job.passportId)
      : undefined;

    const suggestions: string[] = [
      `Suggested inspection focus for ${job.serviceCategory}: verify braking, drivetrain wear, and torque specs.`,
    ];
    if (passport && passport.records.length > 0) {
      suggestions.push(
        `Passport ${passport.passportId} has ${passport.records.length} prior service record(s) (latest: ${passport.records[0].date}).`,
      );
    }

    const riskFlags: string[] = [];
    if (job.safetyFlagged) {
      riskFlags.push("Safety-critical inspection failure flagged — requires resolution before closure.");
    }
    if (job.variations.some((v) => v.status === "pending")) {
      riskFlags.push("Pending customer approval for additional work variation.");
    }

    return {
      jobReference: job.jobReference,
      suggestions,
      riskFlags,
      draftCustomerExplanation: `Draft explanation (for technician review): We inspected your ${job.bikeLabel} under ${job.serviceName}. Please review any flagged items or approved parts before collection.`,
      disclaimer:
        "Advisory only — AI cannot mark inspections as passed, sign off work, approve charges, or close jobs.",
    };
  }

  // Daily workload summary
  const inProgress = jobs.filter((j) => j.status === "in_progress").length;
  const awaitingParts = jobs.filter((j) => j.status === "awaiting_parts").length;
  const qcPending = jobs.filter((j) => j.qcRequired && j.qcStatus === "pending").length;

  return {
    suggestions: [
      `Active workload: ${jobs.length} total job(s), ${inProgress} in progress, ${qcPending} awaiting QC review.`,
    ],
    riskFlags: awaitingParts > 0 ? [`${awaitingParts} job(s) currently blocked awaiting parts.`] : [],
    disclaimer:
      "Advisory only — AI cannot alter schedules, allocate stock, or confirm customer bookings.",
  };
}
