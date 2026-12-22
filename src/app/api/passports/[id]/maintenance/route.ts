import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import {
  appendAuditLog,
  computeMaintenanceScheduleStatus,
  readEcosystemDb,
  writeEcosystemDb,
} from "@/lib/ecosystem-store";

const scheduleSchema = z.object({
  title: z.string().trim().min(3).max(120),
  componentCategory: z.string().trim().max(60).optional(),
  intervalType: z.enum([
    "time_based",
    "usage_based",
    "service_specific",
    "technician_recommended",
  ]),
  intervalDays: z.number().int().min(1).max(3650).optional(),
  intervalKm: z.number().int().min(50).max(50000).optional(),
  nextDueDate: z.string().trim().min(8).max(20),
  sourceNote: z.string().trim().min(3).max(240),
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
  const parsed = scheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid maintenance schedule" }, { status: 400 });
  }

  const schedule = {
    id: `mnt-${crypto.randomBytes(3).toString("hex")}`,
    ...parsed.data,
    status: computeMaintenanceScheduleStatus(parsed.data.nextDueDate),
  };

  passport.maintenanceSchedules = passport.maintenanceSchedules ?? [];
  passport.maintenanceSchedules.push(schedule);

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "maintenance_schedule_added",
    entityType: "passport",
    entityId: id,
    metadata: { scheduleId: schedule.id },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ schedule, passport }, { status: 201 });
}
