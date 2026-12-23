import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import {
  appendAuditLog,
  createNewPassportId,
  hashSerialNumber,
  maskSerialNumber,
  readEcosystemDb,
  writeEcosystemDb,
} from "@/lib/ecosystem-store";
import { DigitalBikePassport } from "@/types/domain";

const registerBikeSchema = z.object({
  registrationStatus: z.enum(["draft", "active"]).default("active"),
  bicycleType: z.enum([
    "road",
    "gravel",
    "mountain",
    "e-bike",
    "hybrid-commuter",
    "time-trial",
    "cargo-utility",
  ]),
  make: z.string().trim().min(2).max(80),
  model: z.string().trim().min(1).max(100),
  year: z.number().int().min(1980).max(2030),
  frameSize: z.string().trim().min(1).max(30),
  frameColour: z.string().trim().max(60).optional(),
  serialNumber: z.string().trim().max(60).optional(),
  purchaseDate: z.string().trim().max(20).optional(),
  purchaseRetailer: z.string().trim().max(120).optional(),
  purchasePricePence: z.number().int().min(0).max(5000000).optional(),
  description: z.string().trim().max(1000).optional(),
  isEbike: z.boolean().optional(),
  ebikeClassification: z.string().trim().max(80).optional(),
  motorSpec: z.string().trim().max(120).optional(),
  batterySpec: z.string().trim().max(120).optional(),
  drivetrainSpec: z.string().trim().max(140).default("To be specified"),
  brakeSpec: z.string().trim().max(140).default("To be specified"),
  suspensionSpec: z.string().trim().max(140).optional(),
  tyreSetup: z.string().trim().max(140).default("To be specified"),
  photoNames: z.array(z.string().max(160)).max(6).optional(),
  publicShareEnabled: z.boolean().default(true),
  resumePassportId: z.string().optional(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const db = await readEcosystemDb();
  const bikes =
    session.role === "admin" || session.role === "technician"
      ? db.passports
      : db.passports.filter((p) => p.ownerId === session.userId);
  return NextResponse.json({ passports: bikes });
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = registerBikeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const d = parsed.data;
    if (d.registrationStatus === "active" && (!d.serialNumber || d.serialNumber.trim().length < 4)) {
      return NextResponse.json(
        { error: "Frame serial number (minimum 4 characters) is required to activate a Bike Passport." },
        { status: 400 },
      );
    }

    const db = await readEcosystemDb();
    const serialHash = d.serialNumber ? hashSerialNumber(d.serialNumber) : undefined;

    // Duplicate serial number prevention across active passports
    if (serialHash) {
      const duplicate = db.passports.find(
        (p) =>
          p.serialNumberHash === serialHash &&
          p.registrationStatus !== "draft" &&
          p.passportId !== d.resumePassportId,
      );
      if (duplicate) {
        return NextResponse.json(
          {
            error: `A bicycle with this frame serial number is already registered (${duplicate.passportId}).`,
          },
          { status: 409 },
        );
      }
    }

    const nextDate = new Date();
    nextDate.setMonth(nextDate.getMonth() + 6);
    const nextIso = nextDate.toISOString().slice(0, 10);

    // If resuming a draft passport owned by this user
    if (d.resumePassportId) {
      const existing = db.passports.find(
        (p) => p.passportId === d.resumePassportId && p.ownerId === session.userId,
      );
      if (!existing) {
        return NextResponse.json({ error: "Draft passport not found" }, { status: 404 });
      }
      Object.assign(existing, {
        ...d,
        serialNumberMasked: d.serialNumber ? maskSerialNumber(d.serialNumber) : existing.serialNumberMasked,
        serialNumberHash: serialHash ?? existing.serialNumberHash,
      });
      await writeEcosystemDb(db);
      return NextResponse.json({ passport: existing });
    }

    const passportId = createNewPassportId();
    const newPassport: DigitalBikePassport = {
      passportId,
      ownerId: session.userId,
      ownerReference: `Registered Owner (${session.name})`,
      registrationStatus: d.registrationStatus,
      bicycleType: d.bicycleType,
      make: d.make,
      model: d.model,
      year: d.year,
      frameSize: d.frameSize,
      frameColour: d.frameColour,
      serialNumberMasked: d.serialNumber ? maskSerialNumber(d.serialNumber) : "PENDING",
      serialNumberHash: serialHash,
      purchaseDate: d.purchaseDate,
      purchaseRetailer: d.purchaseRetailer,
      purchasePricePence: d.purchasePricePence,
      description: d.description,
      isEbike: d.isEbike || d.bicycleType === "e-bike",
      ebikeClassification: d.ebikeClassification,
      motorSpec: d.motorSpec,
      batterySpec: d.batterySpec,
      drivetrainSpec: d.drivetrainSpec,
      brakeSpec: d.brakeSpec,
      suspensionSpec: d.suspensionSpec,
      tyreSetup: d.tyreSetup,
      photoUrls: ["/images/service-complete.jpg"],
      componentInventory: [],
      maintenanceSchedules: [
        {
          id: `mnt-${Date.now()}`,
          title: "6-Month Baseline Safety & Drivetrain Inspection",
          intervalType: "time_based",
          intervalDays: 180,
          nextDueDate: nextIso,
          sourceNote: "Configurable Avorria default interval (verify against manufacturer guide).",
          status: "optimal",
        },
      ],
      upgradeHistory: [],
      ownershipHistory: [
        {
          ownerLabel: session.name,
          acquiredAt: new Date().toISOString(),
        },
      ],
      maintenanceStatus: "optimal",
      nextRecommendedServiceDate: nextIso,
      recommendedActions: ["Initial baseline inspection recommended within 6 months"],
      publicShareEnabled: d.publicShareEnabled,
      records: [],
    };

    db.passports.push(newPassport);
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action:
        d.registrationStatus === "draft"
          ? "bike_passport_draft_saved"
          : "bike_passport_registered",
      entityType: "passport",
      entityId: passportId,
    });
    await writeEcosystemDb(db);

    return NextResponse.json({ passport: newPassport }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to register bicycle" }, { status: 500 });
  }
}
