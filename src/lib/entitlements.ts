import crypto from "crypto";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { SERVICE_PLANS } from "@/data/service-plans";
import { getServiceBySlug } from "@/data/services";
import { calculateBookingQuote } from "@/lib/booking-calculator";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import {
  BicycleType,
  EntitlementTransactionRecord,
  MembershipPlan,
  ServicePlanDefinition,
  ServicePlanEntitlementRecord,
} from "@/types/domain";

export interface VerifiedEntitlementSummary {
  membershipTier: string;
  membershipStatus: string;
  verifiedMembershipPayment: boolean;
  labourDiscountPercent: number;
  priorityWindow: string;
  activePlans: Array<
    ServicePlanEntitlementRecord & {
      planName: string;
      remainingVisits: number;
      eligibleBicycleTypes: BicycleType[];
    }
  >;
  totalRemainingVisits: number;
}

export function getMembershipConfigs(db: EcosystemDatabase): MembershipPlan[] {
  return db.membershipPlanConfigs && db.membershipPlanConfigs.length > 0
    ? db.membershipPlanConfigs
    : MEMBERSHIP_PLANS;
}

export function getServicePlanConfigs(db: EcosystemDatabase): ServicePlanDefinition[] {
  return db.servicePlanConfigs && db.servicePlanConfigs.length > 0
    ? db.servicePlanConfigs
    : SERVICE_PLANS;
}

export function getUserEntitlementSummary(
  db: EcosystemDatabase,
  userId: string,
): VerifiedEntitlementSummary {
  const membership = db.memberships.find((m) => m.userId === userId);
  const configs = getMembershipConfigs(db);
  const planConfigs = getServicePlanConfigs(db);

  const isVerifiedActiveMembership = Boolean(
    membership &&
      membership.verifiedPayment &&
      membership.status === "active" &&
      new Date(membership.currentPeriodEnd).getTime() > Date.now(),
  );

  const tierConfig = isVerifiedActiveMembership
    ? configs.find((c) => c.id === membership?.tier)
    : configs.find((c) => c.id === "avorria-free");

  const now = Date.now();
  const activePlans = db.servicePlanEntitlements
    .filter(
      (e) =>
        e.userId === userId &&
        e.verifiedPayment &&
        e.status === "active" &&
        new Date(e.expiresAt).getTime() > now &&
        e.includedVisitsUsed < e.includedVisitsTotal,
    )
    .map((e) => {
      const def = planConfigs.find((p) => p.slug === e.planSlug);
      return {
        ...e,
        planName: def?.name ?? e.planSlug,
        remainingVisits: Math.max(0, e.includedVisitsTotal - e.includedVisitsUsed),
        eligibleBicycleTypes: def?.eligibleBicycleTypes ?? [],
      };
    });

  return {
    membershipTier: isVerifiedActiveMembership ? (membership?.tier ?? "avorria-free") : "avorria-free",
    membershipStatus: membership?.status ?? "active",
    verifiedMembershipPayment: isVerifiedActiveMembership,
    labourDiscountPercent: tierConfig?.labourDiscountPercent ?? 0,
    priorityWindow: tierConfig?.priorityWindow ?? "Standard booking queue",
    activePlans,
    totalRemainingVisits: activePlans.reduce((s, p) => s + p.remainingVisits, 0),
  };
}

export function allocateServicePlanEntitlement(
  db: EcosystemDatabase,
  params: {
    userId: string;
    planSlug: string;
    bicycleId?: string;
    contractPricePence?: number;
    expiresAt?: string;
  },
): ServicePlanEntitlementRecord | null {
  const planConfigs = getServicePlanConfigs(db);
  const def = planConfigs.find((p) => p.slug === params.planSlug);
  if (!def) return null;

  const expires = new Date();
  expires.setFullYear(expires.getFullYear() + 1);
  const expiresAt = params.expiresAt ?? expires.toISOString();

  const entitlement: ServicePlanEntitlementRecord = {
    id: `ent-${crypto.randomBytes(4).toString("hex")}`,
    userId: params.userId,
    bicycleId: params.bicycleId,
    planSlug: def.slug,
    contractPricePence: params.contractPricePence ?? def.annualPricePence,
    includedVisitsTotal: def.includedVisitsPerYear,
    includedVisitsUsed: 0,
    verifiedPayment: true,
    status: "active",
    expiresAt,
    createdAt: new Date().toISOString(),
  };

  db.servicePlanEntitlements.push(entitlement);
  db.entitlementTransactions = db.entitlementTransactions ?? [];
  const tx: EntitlementTransactionRecord = {
    id: `etx-${crypto.randomBytes(4).toString("hex")}`,
    entitlementId: entitlement.id,
    userId: params.userId,
    bicycleId: params.bicycleId,
    transactionType: "allocate",
    visitsDelta: def.includedVisitsPerYear,
    notes: `Allocated ${def.includedVisitsPerYear} included visits for ${def.name}`,
    createdAt: new Date().toISOString(),
  };
  db.entitlementTransactions.push(tx);

  return entitlement;
}

export function redeemServicePlanEntitlement(
  db: EcosystemDatabase,
  params: {
    entitlementId: string;
    userId: string;
    bicycleType: BicycleType;
    registeredBikeId?: string;
    bookingReference: string;
  },
): { ok: boolean; error?: string; transaction?: EntitlementTransactionRecord } {
  const entitlement = db.servicePlanEntitlements.find(
    (e) => e.id === params.entitlementId && e.userId === params.userId,
  );
  if (!entitlement) {
    return { ok: false, error: "Service plan entitlement not found for this account." };
  }
  if (!entitlement.verifiedPayment || entitlement.status !== "active") {
    return { ok: false, error: "Service plan entitlement is not active or payment is unverified." };
  }
  if (new Date(entitlement.expiresAt).getTime() <= Date.now()) {
    entitlement.status = "expired";
    return { ok: false, error: "Service plan entitlement has expired." };
  }
  if (entitlement.includedVisitsUsed >= entitlement.includedVisitsTotal) {
    entitlement.status = "exhausted";
    return { ok: false, error: "No remaining included visits on this service plan." };
  }

  db.entitlementTransactions = db.entitlementTransactions ?? [];
  const duplicate = db.entitlementTransactions.find(
    (t) =>
      t.entitlementId === entitlement.id &&
      t.bookingReference === params.bookingReference &&
      t.transactionType === "redeem",
  );
  if (duplicate) {
    return { ok: false, error: "Duplicate entitlement redemption blocked for this booking." };
  }

  if (entitlement.bicycleId && entitlement.bicycleId !== params.registeredBikeId) {
    return {
      ok: false,
      error: "This service plan entitlement is tied to a different registered bicycle.",
    };
  }

  const planConfigs = getServicePlanConfigs(db);
  const def = planConfigs.find((p) => p.slug === entitlement.planSlug);
  if (def && !def.eligibleBicycleTypes.includes(params.bicycleType)) {
    return {
      ok: false,
      error: `Bicycle type (${params.bicycleType}) is not eligible under ${def.name}.`,
    };
  }

  entitlement.includedVisitsUsed += 1;
  if (entitlement.includedVisitsUsed >= entitlement.includedVisitsTotal) {
    entitlement.status = "exhausted";
  }

  const tx: EntitlementTransactionRecord = {
    id: `etx-${crypto.randomBytes(4).toString("hex")}`,
    entitlementId: entitlement.id,
    userId: params.userId,
    bicycleId: params.registeredBikeId,
    bookingReference: params.bookingReference,
    transactionType: "redeem",
    visitsDelta: -1,
    notes: `Redeemed 1 included visit on booking ${params.bookingReference}`,
    createdAt: new Date().toISOString(),
  };
  db.entitlementTransactions.push(tx);

  return { ok: true, transaction: tx };
}

export function calculateServerSideBookingPricing(
  db: EcosystemDatabase,
  params: {
    userId?: string;
    postcode: string;
    bikes: Array<{
      bicycleType: BicycleType;
      serviceSlug: string;
      extraIds: string[];
      registeredBikeId?: string;
    }>;
    useEntitlementId?: string;
    waiveVisitCharges?: boolean;
  },
) {
  const lines = params.bikes.map((b) => ({ serviceSlug: b.serviceSlug, extraIds: b.extraIds }));
  let baseQuote = calculateBookingQuote(params.postcode, lines, { waiveVisitCharges: params.waiveVisitCharges });

  let memberDiscountPence = 0;
  let entitlementCreditPence = 0;
  let appliedBenefitLabel: string | null = null;
  let appliedEntitlementId: string | null = null;

  if (params.userId) {
    const summary = getUserEntitlementSummary(db, params.userId);

    if (params.useEntitlementId) {
      const target = summary.activePlans.find((p) => p.id === params.useEntitlementId);
      const firstBike = params.bikes[0];
      const firstService = firstBike ? getServiceBySlug(firstBike.serviceSlug) : undefined;
      if (
        target &&
        firstBike &&
        firstService &&
        target.remainingVisits > 0 &&
        (!target.bicycleId || target.bicycleId === firstBike.registeredBikeId) &&
        target.eligibleBicycleTypes.includes(firstBike.bicycleType)
      ) {
        entitlementCreditPence = firstService.pricePence;
        appliedBenefitLabel = `${target.planName} — 1 Included Visit Applied (-£${(
          entitlementCreditPence / 100
        ).toFixed(0)})`;
        appliedEntitlementId = target.id;
      }
    }

    if (entitlementCreditPence === 0 && summary.labourDiscountPercent > 0) {
      memberDiscountPence = Math.round(
        (baseQuote.subtotalPence * summary.labourDiscountPercent) / 100,
      );
      appliedBenefitLabel = `${summary.membershipTier.toUpperCase()} — ${summary.labourDiscountPercent}% Member Labour Discount`;
    }
  }

  if (params.userId) {
    const { verifiedMembershipPayment } = getUserEntitlementSummary(db, params.userId);
    if (verifiedMembershipPayment || appliedEntitlementId) {
      baseQuote = calculateBookingQuote(params.postcode, lines, { waiveVisitCharges: true });
    }
  }

  const finalSubtotalPence = Math.max(
    0,
    baseQuote.subtotalPence - entitlementCreditPence - memberDiscountPence,
  );

  return {
    ...baseQuote,
    baseSubtotalPence: baseQuote.subtotalPence,
    memberDiscountPence,
    entitlementCreditPence,
    appliedBenefitLabel,
    appliedEntitlementId,
    finalSubtotalPence,
    finalTotalPence: finalSubtotalPence + baseQuote.callOutPence + baseQuote.travelFeePence,
  };
}
