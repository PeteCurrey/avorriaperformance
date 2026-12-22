import crypto from "crypto";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { AiRecommendationRecord, DigitalBikePassport } from "@/types/domain";

/**
 * Generates structured, evidence-backed recommendations from verified passport data
 * (maintenance schedules, component wear, and service records).
 * Never alters verified technician service records.
 */
export function generatePassportRecommendations(
  db: EcosystemDatabase,
  userId: string,
  passport: DigitalBikePassport,
): AiRecommendationRecord[] {
  db.aiRecommendations = db.aiRecommendations ?? [];
  const created: AiRecommendationRecord[] = [];
  const nowIso = new Date().toISOString();

  // 1. Overdue or upcoming maintenance schedules
  for (const sched of passport.maintenanceSchedules ?? []) {
    const dueMs = new Date(sched.nextDueDate).getTime();
    const isOverdue = dueMs < Date.now();
    const isUpcoming = !isOverdue && dueMs - Date.now() <= 1000 * 60 * 60 * 24 * 30;
    if (!isOverdue && !isUpcoming) continue;

    const exists = db.aiRecommendations.some(
      (r) =>
        r.userId === userId &&
        r.passportId === passport.passportId &&
        r.status === "active" &&
        r.description.includes(sched.title),
    );
    if (exists) continue;

    const rec: AiRecommendationRecord = {
      id: `rec-${crypto.randomBytes(4).toString("hex")}`,
      userId,
      passportId: passport.passportId,
      category: passport.bicycleType === "mountain" ? "suspension" : "maintenance",
      description: `${isOverdue ? "Overdue" : "Upcoming"}: ${sched.title} (Due ${sched.nextDueDate}).`,
      supportingEvidence: [
        `Schedule Rule: ${sched.intervalType.replace("_", " ")}`,
        `Source: ${sched.sourceNote}`,
      ],
      sourceProvenance: "maintenance_schedule",
      confidence: "verified_record",
      priority: isOverdue ? "attention_required" : "recommended",
      status: "active",
      recommendedServiceSlug:
        passport.bicycleType === "mountain" ? "suspension" : "essential-service",
      reviewByDate: sched.nextDueDate,
      createdAt: nowIso,
    };
    db.aiRecommendations.push(rec);
    created.push(rec);
  }

  // 2. Component wear alerts
  for (const cmp of passport.componentInventory) {
    if (cmp.wearStatus !== "replace_soon" && cmp.wearStatus !== "monitor") continue;
    const exists = db.aiRecommendations.some(
      (r) =>
        r.userId === userId &&
        r.passportId === passport.passportId &&
        r.status === "active" &&
        r.description.includes(cmp.name),
    );
    if (exists) continue;

    const isAction = cmp.wearStatus === "replace_soon";
    const rec: AiRecommendationRecord = {
      id: `rec-${crypto.randomBytes(4).toString("hex")}`,
      userId,
      passportId: passport.passportId,
      category:
        cmp.category.toLowerCase().includes("fork") || cmp.category.toLowerCase().includes("shock")
          ? "suspension"
          : cmp.category.toLowerCase().includes("brake")
            ? "brakes"
            : "drivetrain",
      description: `${cmp.category} (${cmp.name}) is flagged as "${cmp.wearStatus.replace("_", " ")}".`,
      supportingEvidence: [
        `Component Inventory Entry: ${cmp.name} (Installed ${cmp.installedDate})`,
      ],
      sourceProvenance: "component_inventory",
      confidence: "verified_record",
      priority: isAction ? "attention_required" : "informational",
      status: "active",
      recommendedServiceSlug:
        cmp.category.toLowerCase().includes("fork") ? "suspension" : "complete-service",
      createdAt: nowIso,
    };
    db.aiRecommendations.push(rec);
    created.push(rec);
  }

  return created;
}

export function expireOldRecommendations(db: EcosystemDatabase): void {
  const now = Date.now();
  for (const rec of db.aiRecommendations ?? []) {
    if (
      rec.status === "active" &&
      rec.reviewByDate &&
      new Date(rec.reviewByDate).getTime() + 1000 * 60 * 60 * 24 * 60 < now
    ) {
      rec.status = "expired";
    }
  }
}
