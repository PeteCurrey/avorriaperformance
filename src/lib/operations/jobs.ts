import crypto from "crypto";
import {
  addServiceEntryToPassport,
  EcosystemDatabase,
} from "@/lib/ecosystem-store";
import { lookupPostcodeArea } from "@/lib/booking-calculator";
import { getServiceBySlug } from "@/data/services";
import {
  EngineeringJob,
  InspectionOutcome,
  JobStatus,
  JobVariation,
} from "@/types/domain";

const VALID_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  request_received: ["awaiting_review", "ready_to_schedule", "cancelled"],
  awaiting_review: ["awaiting_customer_approval", "ready_to_schedule", "cancelled"],
  awaiting_customer_approval: ["ready_to_schedule", "cancelled"],
  ready_to_schedule: ["scheduled", "assigned", "cancelled"],
  scheduled: ["assigned", "in_progress", "cancelled"],
  assigned: ["in_progress", "scheduled", "awaiting_parts", "cancelled"],
  in_progress: [
    "awaiting_parts",
    "awaiting_customer_decision",
    "quality_inspection",
    "ready_for_collection_delivery",
    "completed",
    "cancelled",
  ],
  awaiting_parts: ["in_progress", "assigned", "cancelled"],
  awaiting_customer_decision: ["in_progress", "awaiting_parts", "cancelled"],
  quality_inspection: ["in_progress", "ready_for_collection_delivery", "completed"],
  ready_for_collection_delivery: ["completed", "closed"],
  completed: ["closed"],
  closed: [],
  cancelled: [],
};

const scheduleLocks = new Map<string, Promise<unknown>>();

export async function withScheduleLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = scheduleLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  scheduleLocks.set(key, prev.then(() => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (scheduleLocks.get(key) === current) {
      scheduleLocks.delete(key);
    }
  }
}

export function sanitizeJobForCustomer(job: EngineeringJob): EngineeringJob {
  const clone = { ...job };
  delete clone.internalNotes;
  return {
    ...clone,
    partsCostPence: 0, // Internal cost price redacted from customer view
  };
}

export function pushOperationalNotification(
  db: EcosystemDatabase,
  params: {
    recipientUserId?: string;
    organisationId?: string;
    jobReference?: string;
    eventType: string;
    message: string;
  },
): void {
  db.operationalNotifications = db.operationalNotifications ?? [];
  db.operationalNotifications.unshift({
    id: `opn-${crypto.randomBytes(3).toString("hex")}`,
    ...params,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export function createJobsFromOrigin(
  db: EcosystemDatabase,
  params: {
    originType: EngineeringJob["originType"];
    originReference: string;
    customerId?: string;
    organisationId?: string;
    customerName: string;
    customerContact?: string;
    deliveryMode: "mobile" | "workshop";
    locationAddress: string;
    postcode?: string;
    scheduledDate?: string;
    scheduledWindow?: string;
    bikes: Array<{
      passportId?: string;
      bikeLabel: string;
      serviceSlug: string;
      quotedLabourPence?: number;
      discountPence?: number;
      entitlementCoveredPence?: number;
    }>;
    travelFeePence?: number;
  },
): EngineeringJob[] {
  db.engineeringJobs = db.engineeringJobs ?? [];
  const created: EngineeringJob[] = [];
  const now = new Date().toISOString();

  params.bikes.forEach((bike, index) => {
    const service = getServiceBySlug(bike.serviceSlug);
    const jobId = `job-${crypto.randomBytes(3).toString("hex")}`;
    const jobRef = `AV-JOB-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const job: EngineeringJob = {
      id: jobId,
      jobReference: jobRef,
      originType: params.originType,
      originReference: params.originReference,
      customerId: params.customerId,
      organisationId: params.organisationId,
      customerName: params.customerName,
      customerContact: params.customerContact,
      passportId: bike.passportId,
      bikeLabel: bike.bikeLabel,
      serviceSlug: bike.serviceSlug,
      serviceName: service?.name ?? bike.serviceSlug,
      serviceCategory: service?.category ?? "core-servicing",
      deliveryMode: params.deliveryMode,
      locationAddress: params.locationAddress,
      postcode: params.postcode,
      scheduledDate: params.scheduledDate,
      scheduledWindow: params.scheduledWindow,
      estimatedDurationMinutes: service?.estimatedDurationMinutes ?? 60,
      priority: "normal",
      status: "request_received",
      statusHistory: [
        {
          toStatus: "request_received",
          changedBy: params.customerId ?? "system",
          reason: `Created from ${params.originType} ${params.originReference}`,
          changedAt: now,
        },
      ],
      inspections: [
        {
          id: `ins-${crypto.randomBytes(2).toString("hex")}`,
          area: "Braking system",
          label: "Brake pads, rotors & hydraulic/cable feel",
          outcome: "not_inspected",
          safetyCritical: true,
        },
        {
          id: `ins-${crypto.randomBytes(2).toString("hex")}`,
          area: "Steering & headset",
          label: "Headset play & stem/bar integrity",
          outcome: "not_inspected",
          safetyCritical: true,
        },
        {
          id: `ins-${crypto.randomBytes(2).toString("hex")}`,
          area: "Drivetrain",
          label: "Chain wear, cassette & shifting calibration",
          outcome: "not_inspected",
          safetyCritical: false,
        },
        {
          id: `ins-${crypto.randomBytes(2).toString("hex")}`,
          area: "Fasteners & torque",
          label: "Critical fastener torque verification",
          outcome: "not_inspected",
          safetyCritical: true,
        },
      ],
      safetyFlagged: false,
      qcRequired:
        service?.category === "performance-engineering" ||
        service?.category === "suspension" ||
        service?.slug === "complete-service",
      qcStatus: "pending",
      qcReviews: [],
      variations: [],
      allocatedParts: [],
      technicianNotes: "",
      quotedLabourPence: bike.quotedLabourPence ?? service?.pricePence ?? 0,
      additionalLabourPence: 0,
      partsRevenuePence: 0,
      partsCostPence: 0,
      travelFeePence: index === 0 ? (params.travelFeePence ?? 0) : 0,
      discountPence: bike.discountPence ?? 0,
      entitlementCoveredPence: bike.entitlementCoveredPence ?? 0,
      collectedAmountPence: 0,
      createdAt: now,
      updatedAt: now,
    };

    db.engineeringJobs!.push(job);
    created.push(job);
  });

  return created;
}

export function transitionJobStatus(
  job: EngineeringJob,
  params: {
    toStatus: JobStatus;
    changedBy: string;
    reason: string;
  },
): { ok: boolean; error?: string } {
  if (job.status === params.toStatus) return { ok: true };
  const allowed = VALID_TRANSITIONS[job.status] ?? [];
  if (!allowed.includes(params.toStatus)) {
    return {
      ok: false,
      error: `Invalid state transition from "${job.status}" to "${params.toStatus}".`,
    };
  }

  // Safety-critical inspection gate before completion/collection
  if (
    params.toStatus === "completed" ||
    params.toStatus === "ready_for_collection_delivery" ||
    params.toStatus === "closed"
  ) {
    const unresolvedCritical = job.inspections.some(
      (i) => i.safetyCritical && i.outcome === "fail" && !i.resolved,
    );
    if (unresolvedCritical) {
      return {
        ok: false,
        error: "Cannot complete job while a safety-critical inspection failure remains unresolved.",
      };
    }
    if (job.qcRequired && job.qcStatus !== "approved") {
      return {
        ok: false,
        error: "Independent Quality Control approval is required before completing this job.",
      };
    }
  }

  const prev = job.status;
  job.status = params.toStatus;
  job.updatedAt = new Date().toISOString();
  job.statusHistory.push({
    fromStatus: prev,
    toStatus: params.toStatus,
    changedBy: params.changedBy,
    reason: params.reason,
    changedAt: job.updatedAt,
  });

  return { ok: true };
}

export async function scheduleEngineeringJob(
  db: EcosystemDatabase,
  params: {
    jobId: string;
    engineerId: string;
    resourceId?: string;
    scheduledDate: string;
    scheduledWindow: string;
    actorId: string;
  },
): Promise<{ ok: boolean; statusCode: number; error?: string; job?: EngineeringJob }> {
  const lockKey = `${params.scheduledDate}:${params.scheduledWindow}`;
  return withScheduleLock(lockKey, async () => {
    const jobs = db.engineeringJobs ?? [];
    const job = jobs.find((j) => j.id === params.jobId);
    if (!job) {
      return { ok: false, statusCode: 404, error: "Engineering job not found." };
    }

    // Validate mobile coverage if mobile delivery
    if (job.deliveryMode === "mobile" && job.postcode) {
      const cov = lookupPostcodeArea(job.postcode);
      if (!cov.matched) {
        return {
          ok: false,
          statusCode: 400,
          error: `Unverified mobile coverage for postcode ${job.postcode}: ${cov.message}`,
        };
      }
    }

    // Check engineer double-booking
    const engConflict = jobs.find(
      (j) =>
        j.id !== job.id &&
        j.assignedEngineerId === params.engineerId &&
        j.scheduledDate === params.scheduledDate &&
        j.scheduledWindow === params.scheduledWindow &&
        j.status !== "cancelled" &&
        j.status !== "closed",
    );
    if (engConflict) {
      return {
        ok: false,
        statusCode: 409,
        error: `Engineer already assigned to ${engConflict.jobReference} in this slot.`,
      };
    }

    // Check workshop/mobile resource double-booking
    if (params.resourceId) {
      const resConflict = jobs.find(
        (j) =>
          j.id !== job.id &&
          j.resourceId === params.resourceId &&
          j.scheduledDate === params.scheduledDate &&
          j.scheduledWindow === params.scheduledWindow &&
          j.status !== "cancelled" &&
          j.status !== "closed",
      );
      if (resConflict) {
        return {
          ok: false,
          statusCode: 409,
          error: `Resource already reserved by ${resConflict.jobReference} in this slot.`,
        };
      }
    }

    job.assignedEngineerId = params.engineerId;
    job.resourceId = params.resourceId;
    job.scheduledDate = params.scheduledDate;
    job.scheduledWindow = params.scheduledWindow;
    if (job.status === "request_received" || job.status === "ready_to_schedule" || job.status === "scheduled") {
      job.status = "assigned";
      job.statusHistory.push({
        toStatus: "assigned",
        changedBy: params.actorId,
        reason: `Scheduled & assigned for ${params.scheduledDate} (${params.scheduledWindow})`,
        changedAt: new Date().toISOString(),
      });
    }
    job.updatedAt = new Date().toISOString();

    pushOperationalNotification(db, {
      recipientUserId: job.customerId,
      organisationId: job.organisationId,
      jobReference: job.jobReference,
      eventType: "engineer_assigned",
      message: `Job ${job.jobReference} scheduled for ${params.scheduledDate} (${params.scheduledWindow}).`,
    });

    return { ok: true, statusCode: 200, job };
  });
}

export function recordInspectionOutcome(
  db: EcosystemDatabase,
  job: EngineeringJob,
  params: {
    inspectionId: string;
    outcome: InspectionOutcome;
    notes?: string;
    resolved?: boolean;
    engineerId: string;
  },
): { ok: boolean; error?: string } {
  const item = job.inspections.find((i) => i.id === params.inspectionId);
  if (!item) return { ok: false, error: "Inspection item not found." };

  item.outcome = params.outcome;
  item.notes = params.notes ?? item.notes;
  item.resolved = params.resolved ?? item.resolved;
  item.recordedBy = params.engineerId;
  item.recordedAt = new Date().toISOString();

  if (item.safetyCritical && params.outcome === "fail" && !item.resolved) {
    job.safetyFlagged = true;
    pushOperationalNotification(db, {
      recipientUserId: job.customerId,
      organisationId: job.organisationId,
      jobReference: job.jobReference,
      eventType: "safety_failure_flagged",
      message: `Safety-critical inspection failure on ${job.jobReference}: ${item.label}.`,
    });
  } else {
    job.safetyFlagged = job.inspections.some(
      (i) => i.safetyCritical && i.outcome === "fail" && !i.resolved,
    );
  }

  job.updatedAt = new Date().toISOString();
  return { ok: true };
}

export function submitQualityReview(
  job: EngineeringJob,
  params: {
    reviewerId: string;
    reviewerName: string;
    decision: "approved" | "rejected";
    comments: string;
  },
): { ok: boolean; statusCode: number; error?: string } {
  if (job.assignedEngineerId === params.reviewerId) {
    return {
      ok: false,
      statusCode: 403,
      error: "Independent Quality Control required: an engineer cannot approve their own work.",
    };
  }

  const review = {
    id: `qcr-${crypto.randomBytes(3).toString("hex")}`,
    jobId: job.id,
    reviewerId: params.reviewerId,
    reviewerName: params.reviewerName,
    decision: params.decision,
    comments: params.comments,
    createdAt: new Date().toISOString(),
  };

  job.qcReviews.push(review);
  job.qcStatus = params.decision;
  if (params.decision === "rejected") {
    transitionJobStatus(job, {
      toStatus: "in_progress",
      changedBy: params.reviewerId,
      reason: `QC rejected: ${params.comments}`,
    });
  }
  job.updatedAt = new Date().toISOString();
  return { ok: true, statusCode: 200 };
}

export function createJobVariation(
  db: EcosystemDatabase,
  job: EngineeringJob,
  params: {
    reason: string;
    description: string;
    partsPence: number;
    labourPence: number;
    expiresAt?: string;
  },
): JobVariation {
  const variation: JobVariation = {
    id: `var-${crypto.randomBytes(3).toString("hex")}`,
    jobId: job.id,
    reason: params.reason,
    description: params.description,
    partsPence: params.partsPence,
    labourPence: params.labourPence,
    additionalTotalPence: params.partsPence + params.labourPence,
    status: "pending",
    expiresAt: params.expiresAt,
    createdAt: new Date().toISOString(),
  };

  job.variations.push(variation);
  if (job.status === "in_progress") {
    transitionJobStatus(job, {
      toStatus: "awaiting_customer_decision",
      changedBy: job.assignedEngineerId ?? "engineer",
      reason: `Variation ${variation.id} submitted for customer approval`,
    });
  }

  pushOperationalNotification(db, {
    recipientUserId: job.customerId,
    organisationId: job.organisationId,
    jobReference: job.jobReference,
    eventType: "additional_work_requested",
    message: `Additional work approval requested on ${job.jobReference}: ${params.description} (+£${(
      variation.additionalTotalPence / 100
    ).toFixed(2)}).`,
  });

  return variation;
}

export function decideJobVariation(
  job: EngineeringJob,
  params: {
    variationId: string;
    decision: "approved" | "rejected";
    customerUserId: string;
  },
): { ok: boolean; statusCode: number; error?: string; variation?: JobVariation } {
  if (job.customerId && job.customerId !== params.customerUserId) {
    return {
      ok: false,
      statusCode: 403,
      error: "Only the customer can approve or reject chargeable additional work.",
    };
  }

  const variation = job.variations.find((v) => v.id === params.variationId);
  if (!variation) {
    return { ok: false, statusCode: 404, error: "Variation not found." };
  }
  if (variation.status !== "pending") {
    return {
      ok: false,
      statusCode: 400,
      error: `Variation is already ${variation.status}.`,
    };
  }
  if (variation.expiresAt && new Date(variation.expiresAt).getTime() < Date.now()) {
    variation.status = "expired";
    return { ok: false, statusCode: 400, error: "Variation approval window has expired." };
  }

  variation.status = params.decision;
  variation.decidedBy = params.customerUserId;
  variation.decidedAt = new Date().toISOString();

  if (params.decision === "approved") {
    job.additionalLabourPence += variation.labourPence;
    job.partsRevenuePence += variation.partsPence;
  }

  if (job.status === "awaiting_customer_decision") {
    transitionJobStatus(job, {
      toStatus: "in_progress",
      changedBy: params.customerUserId,
      reason: `Customer ${params.decision} variation ${variation.id}`,
    });
  }

  job.updatedAt = new Date().toISOString();
  return { ok: true, statusCode: 200, variation };
}

export async function completeJobAndUpdatePassport(
  db: EcosystemDatabase,
  job: EngineeringJob,
  params: {
    engineerId: string;
    engineerName: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  const res = transitionJobStatus(job, {
    toStatus: "completed",
    changedBy: params.engineerId,
    reason: "Engineering work and inspection completed",
  });
  if (!res.ok) return res;

  if (job.passportId) {
    await addServiceEntryToPassport(db, job.passportId, {
      recordId: `SRV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      date: new Date().toISOString().slice(0, 10),
      serviceName: job.serviceName,
      organisationName: "AVORRIA Performance Engineering",
      technicianId: params.engineerId,
      technicianName: params.engineerName,
      technicianCredential: "Avorria Certified Mobile Engineer",
      workCompleted: job.inspections
        .filter((i) => i.outcome === "pass" || i.outcome === "advisory")
        .map((i) => `${i.label} (${i.outcome})`),
      partsInstalled: job.allocatedParts.map((p) => ({
        part: `${p.partName} ×${p.quantity}`,
        approvedByCustomer: true,
        costPence: p.unitSellPricePence * p.quantity,
      })),
      measurements: [],
      inspectionFindings: job.inspections
        .filter((i) => i.notes)
        .map((i) => `${i.area}: ${i.notes}`),
      recommendations: [],
      customerApprovedAt: new Date().toISOString(),
      signedOff: true,
    });
  }

  pushOperationalNotification(db, {
    recipientUserId: job.customerId,
    organisationId: job.organisationId,
    jobReference: job.jobReference,
    eventType: "job_completed",
    message: `Work on ${job.jobReference} (${job.bikeLabel}) is complete.`,
  });

  return { ok: true };
}

export function calculateJobFinancials(job: EngineeringJob) {
  const quotedValuePence = job.quotedLabourPence + job.travelFeePence - job.discountPence;
  const authorisedAdditionalPence = job.variations
    .filter((v) => v.status === "approved")
    .reduce((s, v) => s + v.additionalTotalPence, 0);
  const authorisedTotalPence = Math.max(
    0,
    quotedValuePence + authorisedAdditionalPence - job.entitlementCoveredPence,
  );
  const partsMarginPence = job.partsRevenuePence - job.partsCostPence;
  const grossContributionPence =
    job.quotedLabourPence + job.additionalLabourPence - job.discountPence + partsMarginPence;

  return {
    quotedValuePence,
    authorisedAdditionalPence,
    authorisedTotalPence,
    collectedAmountPence: job.collectedAmountPence,
    outstandingBalancePence: Math.max(0, authorisedTotalPence - job.collectedAmountPence),
    partsMarginPence,
    grossContributionPence,
  };
}
