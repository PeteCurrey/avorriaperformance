import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const db = await readEcosystemDb();
  const profile = (db.cyclingProfiles ?? []).find((p) => p.userId === session.userId) ?? {
    userId: session.userId,
    aiPersonalisationEnabled: true,
    updatedAt: new Date().toISOString(),
  };
  return NextResponse.json({ profile });
}

const profileSchema = z.object({
  primaryDiscipline: z.string().trim().max(80).optional(),
  ridingFrequency: z.string().trim().max(80).optional(),
  typicalTerrain: z.string().trim().max(120).optional(),
  riderWeightKg: z.number().min(30).max(160).optional(),
  performancePriorities: z.string().trim().max(160).optional(),
  preferredRidingStyle: z.string().trim().max(80).optional(),
  experienceLevel: z.string().trim().max(80).optional(),
  preferredMaintenanceApproach: z.string().trim().max(120).optional(),
  aiPersonalisationEnabled: z.boolean().default(true),
});

export async function PUT(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cycling profile" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  db.cyclingProfiles = db.cyclingProfiles ?? [];
  const idx = db.cyclingProfiles.findIndex((p) => p.userId === session.userId);
  const updated = {
    userId: session.userId,
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };

  if (idx >= 0) {
    db.cyclingProfiles[idx] = updated;
  } else {
    db.cyclingProfiles.push(updated);
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "cycling_profile_updated",
    entityType: "cycling_profile",
    entityId: session.userId,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ profile: updated });
}
