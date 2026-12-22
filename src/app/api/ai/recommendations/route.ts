import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { expireOldRecommendations, generatePassportRecommendations } from "@/lib/ai/recommendations";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  expireOldRecommendations(db);

  // Sync recommendations for user's owned passports
  for (const bike of db.passports.filter((p) => p.ownerId === session.userId)) {
    generatePassportRecommendations(db, session.userId, bike);
  }
  await writeEcosystemDb(db);

  const recs = (db.aiRecommendations ?? []).filter((r) => r.userId === session.userId);
  return NextResponse.json({ recommendations: recs });
}

const actionSchema = z.object({
  recommendationId: z.string().min(3),
  status: z.enum(["acknowledged", "dismissed", "completed"]),
});

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid recommendation update" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const rec = (db.aiRecommendations ?? []).find(
    (r) => r.id === parsed.data.recommendationId && r.userId === session.userId,
  );
  if (!rec) {
    return NextResponse.json({ error: "Recommendation not found" }, { status: 404 });
  }

  rec.status = parsed.data.status;
  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: `ai_recommendation_${parsed.data.status}`,
    entityType: "ai_recommendation",
    entityId: rec.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ recommendation: rec });
}
