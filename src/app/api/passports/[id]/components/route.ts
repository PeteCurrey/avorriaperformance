import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const addComponentSchema = z.object({
  category: z.string().trim().min(2).max(60),
  manufacturer: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(100),
  specification: z.string().trim().max(160).optional(),
  serialNumber: z.string().trim().max(60).optional(),
  installedDate: z.string().trim().min(4).max(20),
  purchaseDate: z.string().trim().max(20).optional(),
  serviceIntervalLabel: z.string().trim().max(80).optional(),
  wearStatus: z.enum(["optimal", "monitor", "replace_soon"]).default("optimal"),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const passport = db.passports.find((p) => p.passportId === id);
  if (!passport) {
    return NextResponse.json({ error: "Passport not found" }, { status: 404 });
  }
  if (
    passport.ownerId !== session.userId &&
    session.role !== "technician" &&
    session.role !== "admin"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = addComponentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid component details" }, { status: 400 });
  }

  const item = {
    id: `cmp-${crypto.randomBytes(3).toString("hex")}`,
    category: parsed.data.category,
    manufacturer: parsed.data.manufacturer,
    model: parsed.data.model,
    name: `${parsed.data.manufacturer} ${parsed.data.model}`,
    specification: parsed.data.specification,
    serialNumber: parsed.data.serialNumber,
    installedDate: parsed.data.installedDate,
    purchaseDate: parsed.data.purchaseDate,
    serviceIntervalLabel: parsed.data.serviceIntervalLabel,
    wearStatus: parsed.data.wearStatus,
    replacementHistory: [
      {
        date: parsed.data.installedDate,
        note: `Installed ${parsed.data.manufacturer} ${parsed.data.model}`,
      },
    ],
  };

  passport.componentInventory.push(item);
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "component_added_to_passport",
    entityType: "passport",
    entityId: id,
    metadata: { componentId: item.id, category: item.category },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ component: item, passport }, { status: 201 });
}
