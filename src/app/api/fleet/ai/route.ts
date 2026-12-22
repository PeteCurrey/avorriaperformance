import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { hasFleetPermission, resolveUserFleetContext } from "@/lib/fleet/service";
import { runFleetAiBriefing } from "@/lib/fleet/ai-fleet";

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const requestedOrgId = typeof body.orgId === "string" ? body.orgId : undefined;

  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role, requestedOrgId);

  if (!ctx.organisation || !ctx.memberRole || !hasFleetPermission(ctx.memberRole, "view")) {
    return NextResponse.json({ error: "Access denied for requested fleet organisation" }, { status: 403 });
  }

  const briefing = runFleetAiBriefing(db, {
    organisationId: ctx.organisation.id,
    question: typeof body.question === "string" ? body.question : undefined,
  });

  return NextResponse.json({ briefing });
}
