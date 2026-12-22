import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  const contracts = db.fleetContracts ?? [];
  const activeContracts = contracts.filter((c) => c.status === "active");

  const collectedFleetRevenuePence = db.fleets.reduce((s, f) => s + f.collectedSpendPence, 0);
  const contractedMrrPence = activeContracts.reduce((s, c) => {
    return (
      s +
      (c.billingFrequency === "annual"
        ? Math.round(c.agreedPricePence / 12)
        : c.agreedPricePence)
    );
  }, 0);

  return NextResponse.json({
    organisations: db.fleets,
    contracts,
    serviceRequests: db.fleetServiceRequests ?? [],
    commercialSummary: {
      collectedFleetRevenuePence,
      contractedMrrPence,
      contractedArrPence: contractedMrrPence * 12,
      contractedBikeCount: activeContracts.reduce((s, c) => s + c.contractedBikeQuantity, 0),
    },
  });
}

const adminFleetSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("onboard_organisation"),
    name: z.string().trim().min(2).max(140),
    legalName: z.string().trim().max(140).optional(),
    businessType: z.string().trim().min(2).max(80),
    primaryContactName: z.string().trim().min(2).max(100),
    primaryContactEmail: z.string().trim().email(),
    internalNotes: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("create_contract"),
    organisationId: z.string().min(3),
    structure: z.enum(["per_bike_monthly", "tiered_fleet", "planned_maintenance", "bespoke"]),
    billingFrequency: z.enum(["monthly", "annual", "invoice_only"]),
    agreedPricePence: z.number().int().min(0),
    contractedBikeQuantity: z.number().int().min(1),
    includedVisitsTotal: z.number().int().min(0),
    labourDiscountPercent: z.number().int().min(0).max(50).default(10),
    startDate: z.string().min(8),
    renewalDate: z.string().min(8),
    slaSummary: z.string().min(3).max(240),
    exclusions: z.string().min(3).max(300),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = adminFleetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid admin fleet payload" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const payload = parsed.data;

  if (payload.action === "onboard_organisation") {
    const orgId = `fleet-${crypto.randomBytes(3).toString("hex")}`;
    const org = {
      id: orgId,
      name: payload.name,
      legalName: payload.legalName,
      businessType: payload.businessType,
      managerId: session.userId,
      primaryContactName: payload.primaryContactName,
      primaryContactEmail: payload.primaryContactEmail,
      accountStatus: "active" as const,
      internalNotes: payload.internalNotes,
      locations: [],
      contractTier: "Onboarding",
      annualContractPence: 0,
      collectedSpendPence: 0,
    };
    db.fleets.push(org);
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "admin_fleet_organisation_onboarded",
      entityType: "organisation",
      entityId: orgId,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ organisation: org }, { status: 201 });
  }

  const org = db.fleets.find((f) => f.id === payload.organisationId);
  if (!org) {
    return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
  }

  const contract = {
    id: `ctr-${crypto.randomBytes(3).toString("hex")}`,
    organisationId: org.id,
    contractReference: `AV-CTR-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
    structure: payload.structure,
    status: "active" as const,
    billingFrequency: payload.billingFrequency,
    agreedPricePence: payload.agreedPricePence,
    contractedBikeQuantity: payload.contractedBikeQuantity,
    includedVisitsTotal: payload.includedVisitsTotal,
    includedVisitsUsed: 0,
    labourDiscountPercent: payload.labourDiscountPercent,
    startDate: payload.startDate,
    renewalDate: payload.renewalDate,
    slaSummary: payload.slaSummary,
    exclusions: payload.exclusions,
  };
  db.fleetContracts = db.fleetContracts ?? [];
  db.fleetContracts.push(contract);

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "admin_fleet_contract_created",
    entityType: "fleet_contract",
    entityId: contract.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ contract }, { status: 201 });
}
