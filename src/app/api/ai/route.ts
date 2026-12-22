import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { orchestrateAiRequest } from "@/lib/ai/orchestrator";
import { currentBillingPeriod, getAiPlatformConfig } from "@/lib/ai/entitlements";
import { expireOldRecommendations } from "@/lib/ai/recommendations";
import { getUserEntitlementSummary } from "@/lib/entitlements";
import { MembershipTierId } from "@/types/domain";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  expireOldRecommendations(db);

  const summary = getUserEntitlementSummary(db, session.userId);
  const tier = (summary.membershipTier as MembershipTierId) || "avorria-free";
  const config = getAiPlatformConfig(db);
  const period = currentBillingPeriod();
  const usedThisMonth = (db.aiUsageTransactions ?? []).filter(
    (u) => u.userId === session.userId && u.billingPeriod === period,
  ).length;
  const monthlyLimit =
    session.role === "admin" || session.role === "technician"
      ? 9999
      : config.monthlyAllowances[tier] ?? 10;

  return NextResponse.json({
    conversations: (db.aiConversations ?? []).filter((c) => c.userId === session.userId),
    recommendations: (db.aiRecommendations ?? []).filter((r) => r.userId === session.userId),
    quota: {
      tier,
      usedThisMonth,
      monthlyLimit,
      remainingThisMonth: Math.max(0, monthlyLimit - usedThisMonth),
    },
    enabledCapabilities: config.enabledCapabilities,
    capabilityMinTier: config.capabilityMinTier,
  });
}

const aiRequestSchema = z.object({
  assistantType: z.enum([
    "bike-doctor",
    "service-advisor",
    "maintenance-assistant",
    "bike-builder",
    "suspension-advisor",
    "workshop-assistant",
    "service-reporting",
  ]),
  prompt: z.string().trim().min(3).max(2000),
  passportId: z.string().trim().optional(),
  conversationId: z.string().trim().optional(),
  riderWeightKg: z.number().min(30).max(160).optional(),
  terrain: z.string().trim().max(100).optional(),
  ridingStyle: z.string().trim().max(100).optional(),
  photoNames: z.array(z.string().max(120)).max(5).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required to use AVORRIA AI Cycling Intelligence." },
      { status: 401 },
    );
  }

  const rateKey = `ai:${session.userId}`;
  const limit = checkRateLimit(rateKey, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "AI rate limit exceeded. Please wait a minute before trying again." },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = aiRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid AI request payload" }, { status: 400 });
    }

    const db = await readEcosystemDb();
    const outcome = await orchestrateAiRequest(db, {
      userId: session.userId,
      userEmail: session.email,
      userRole: session.role,
      ...parsed.data,
    });

    if (!outcome.ok) {
      return NextResponse.json(
        { error: outcome.error, quota: outcome.quota },
        { status: outcome.statusCode },
      );
    }

    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: `ai_${parsed.data.assistantType}_invoked`,
      entityType: "ai_diagnostic",
      entityId: outcome.result!.id,
      metadata: { passportId: parsed.data.passportId ?? null },
    });
    await writeEcosystemDb(db);

    return NextResponse.json({
      result: outcome.result,
      quota: outcome.quota,
    });
  } catch {
    return NextResponse.json({ error: "AI diagnostic engine error" }, { status: 500 });
  }
}
