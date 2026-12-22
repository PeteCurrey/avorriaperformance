import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  commitFleetCsvImport,
  hasFleetPermission,
  previewFleetCsvImport,
  resolveUserFleetContext,
} from "@/lib/fleet/service";

const importSchema = z.object({
  mode: z.enum(["preview", "commit"]),
  csvText: z.string().min(10).max(50000),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const db = await readEcosystemDb();
  const ctx = resolveUserFleetContext(db, session.userId, session.role);
  if (!ctx.organisation || !ctx.memberRole || !hasFleetPermission(ctx.memberRole, "manage_assets")) {
    return NextResponse.json({ error: "Insufficient permissions for bulk fleet import" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid CSV import payload" }, { status: 400 });
  }

  if (parsed.data.mode === "preview") {
    const preview = previewFleetCsvImport(db, parsed.data.csvText);
    return NextResponse.json({ preview });
  }

  const result = commitFleetCsvImport(db, {
    organisation: ctx.organisation,
    actorUserId: session.userId,
    csvText: parsed.data.csvText,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: "Bulk import rejected due to validation errors", errors: result.errors },
      { status: 400 },
    );
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "fleet_csv_bulk_imported",
    entityType: "organisation",
    entityId: ctx.organisation.id,
    metadata: { importedCount: result.importedCount },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({
    importedCount: result.importedCount,
    createdPassports: result.createdPassports,
  }, { status: 201 });
}
