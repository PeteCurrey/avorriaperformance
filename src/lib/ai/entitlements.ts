import crypto from "crypto";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { getUserEntitlementSummary } from "@/lib/entitlements";
import { AiAssistantType, AiPlatformConfig, MembershipTierId } from "@/types/domain";

const TIER_RANK: Record<MembershipTierId, number> = {
  "avorria-free": 0,
  "avorria-plus": 1,
  "avorria-performance": 2,
};

export function getAiPlatformConfig(db: EcosystemDatabase): AiPlatformConfig {
  return (
    db.aiConfig ?? {
      enabledCapabilities: {
        "bike-doctor": true,
        "service-advisor": true,
        "maintenance-assistant": true,
        "bike-builder": true,
        "suspension-advisor": true,
        "workshop-assistant": true,
        "service-reporting": true,
      },
      monthlyAllowances: {
        "avorria-free": 10,
        "avorria-plus": 60,
        "avorria-performance": 250,
      },
      capabilityMinTier: {
        "bike-doctor": "avorria-free",
        "service-advisor": "avorria-free",
        "maintenance-assistant": "avorria-free",
        "bike-builder": "avorria-plus",
        "suspension-advisor": "avorria-plus",
        "workshop-assistant": "avorria-free",
        "service-reporting": "avorria-free",
      },
      safetyEscalationEnabled: true,
    }
  );
}

export function currentBillingPeriod(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

export interface AiQuotaCheck {
  allowed: boolean;
  reason?: string;
  statusCode?: number;
  tier: MembershipTierId;
  usedThisMonth: number;
  monthlyLimit: number;
  remainingThisMonth: number;
}

// In-process concurrency lock per user to prevent race-condition quota bypass
const userLocks = new Map<string, Promise<unknown>>();

export async function withAiUserLock<T>(userKey: string, fn: () => Promise<T>): Promise<T> {
  const prev = userLocks.get(userKey) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  userLocks.set(userKey, prev.then(() => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (userLocks.get(userKey) === current) {
      userLocks.delete(userKey);
    }
  }
}

export function checkAndReserveAiEntitlement(
  db: EcosystemDatabase,
  params: {
    userId: string;
    userRole: string;
    assistantType: AiAssistantType;
  },
): AiQuotaCheck {
  const config = getAiPlatformConfig(db);

  if (!config.enabledCapabilities[params.assistantType]) {
    return {
      allowed: false,
      reason: `The ${params.assistantType} capability is currently disabled by administration.`,
      statusCode: 403,
      tier: "avorria-free",
      usedThisMonth: 0,
      monthlyLimit: 0,
      remainingThisMonth: 0,
    };
  }

  // Technicians and admins bypass consumer tier limits for workshop tools
  if (params.userRole === "technician" || params.userRole === "admin") {
    return {
      allowed: true,
      tier: "avorria-performance",
      usedThisMonth: 0,
      monthlyLimit: 9999,
      remainingThisMonth: 9999,
    };
  }

  const summary = getUserEntitlementSummary(db, params.userId);
  const effectiveTier = (summary.membershipTier as MembershipTierId) || "avorria-free";
  const requiredTier = config.capabilityMinTier[params.assistantType] ?? "avorria-free";

  if (TIER_RANK[effectiveTier] < TIER_RANK[requiredTier]) {
    return {
      allowed: false,
      reason: `${params.assistantType} requires ${requiredTier.toUpperCase()} or higher with verified active payment.`,
      statusCode: 403,
      tier: effectiveTier,
      usedThisMonth: 0,
      monthlyLimit: config.monthlyAllowances[effectiveTier],
      remainingThisMonth: 0,
    };
  }

  const period = currentBillingPeriod();
  const usageList = db.aiUsageTransactions ?? [];
  const used = usageList.filter(
    (u) => u.userId === params.userId && u.billingPeriod === period,
  ).length;
  const limit = config.monthlyAllowances[effectiveTier] ?? 10;

  if (used >= limit) {
    return {
      allowed: false,
      reason: `Monthly AI allowance reached (${used}/${limit} interactions on ${effectiveTier.toUpperCase()}). Upgrade membership for higher allowance.`,
      statusCode: 429,
      tier: effectiveTier,
      usedThisMonth: used,
      monthlyLimit: limit,
      remainingThisMonth: 0,
    };
  }

  // Reserve usage atomically inside lock
  db.aiUsageTransactions = usageList;
  db.aiUsageTransactions.push({
    id: `aiu-${crypto.randomBytes(4).toString("hex")}`,
    userId: params.userId,
    billingPeriod: period,
    assistantType: params.assistantType,
    membershipTier: effectiveTier,
    estimatedCostPence: 1,
    createdAt: new Date().toISOString(),
  });

  return {
    allowed: true,
    tier: effectiveTier,
    usedThisMonth: used + 1,
    monthlyLimit: limit,
    remainingThisMonth: Math.max(0, limit - (used + 1)),
  };
}
