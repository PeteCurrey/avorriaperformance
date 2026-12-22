import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession, hashPassword, verifyPassword } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile update" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const user = db.users.find((u) => u.id === session.userId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (parsed.data.name) user.name = parsed.data.name;
  if (typeof parsed.data.phone === "string") user.phone = parsed.data.phone;

  if (parsed.data.newPassword) {
    if (!parsed.data.currentPassword || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    user.passwordHash = hashPassword(parsed.data.newPassword);
  }

  await appendAuditLog(db, {
    actorId: user.id,
    actorRole: user.role,
    action: "account_settings_updated",
    entityType: "user",
    entityId: user.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
  });
}
