import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { currentBillingPeriod, getAiPlatformConfig } from "@/lib/ai/entitlements";

/**
 * Admin AI Controls & Aggregate Commercial Analytics.
 * Privacy-preserving: NEVER exposes private customer conversation text.
 */
export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const config = getAiPlatformConfig(db);
  const usage = db.aiUsageTransactions ?? [];
  const period = currentBillingPeriod();
  const monthlyUsage = usage.filter((u) => u.billingPeriod === period);
  const activeUsers = new Set(monthlyUsage.map((u) => u.userId)).size;

  const usageByTier = {
    "avorria-free": monthlyUsage.filter((u) => u.membershipTier === "avorria-free").length,
    "avorria-plus": monthlyUsage.filter((u) => u.membershipTier === "avorria-plus").length,
    "avorria-performance": monthlyUsage.filter((u) => u.membershipTier === "avorria-performance")
      .length,
  };

  const totalAiCostPence = monthlyUsage.reduce((s, u) => s + u.estimatedCostPence, 0);
  const recs = db.aiRecommendations ?? [];
  const acknowledgedRecs = recs.filter((r) => r.status === "acknowledged" || r.status === "completed").length;

  return NextResponse.json({
    config,
    analytics: {
      billingPeriod: period,
      monthlyActiveAiUsers: activeUsers,
      totalMonthlyInteractions: monthlyUsage.length,
      usageByTier,
      estimatedAiCostPence: totalAiCostPence,
      aiCostPerActiveUserPence: activeUsers > 0 ? Math.round(totalAiCostPence / activeUsers) : 0,
      totalRecommendations: recs.length,
      acknowledgedRecommendationRatePercent:
        recs.length > 0 ? Math.round((acknowledgedRecs / recs.length) * 100) : 0,
      aiAssistedBookingsCount: db.bookings.filter((b) =>
        b.payload.bikes.some((bk) => Boolean(bk.registeredBikeId)),
      ).length,
    },
  });
}

const configUpdateSchema = z.object({
  capability: z
    .enum([
      "bike-doctor",
      "service-advisor",
      "maintenance-assistant",
      "bike-builder",
      "suspension-advisor",
      "workshop-assistant",
      "service-reporting",
    ])
    .optional(),
  enabled: z.boolean().optional(),
  freeAllowance: z.number().int().min(0).max(500).optional(),
  plusAllowance: z.number().int().min(0).max(1000).optional(),
  performanceAllowance: z.number().int().min(0).max(5000).optional(),
});

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = configUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid AI config update" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const config = getAiPlatformConfig(db);

  if (parsed.data.capability && typeof parsed.data.enabled === "boolean") {
    config.enabledCapabilities[parsed.data.capability] = parsed.data.enabled;
  }
  if (typeof parsed.data.freeAllowance === "number") {
    config.monthlyAllowances["avorria-free"] = parsed.data.freeAllowance;
  }
  if (typeof parsed.data.plusAllowance === "number") {
    config.monthlyAllowances["avorria-plus"] = parsed.data.plusAllowance;
  }
  if (typeof parsed.data.performanceAllowance === "number") {
    config.monthlyAllowances["avorria-performance"] = parsed.data.performanceAllowance;
  }

  db.aiConfig = config;
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "admin_ai_config_updated",
    entityType: "ai_config",
    entityId: "global",
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ config });
}
