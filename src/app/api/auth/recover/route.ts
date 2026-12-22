import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const recoveryTokens = new Map<string, { email: string; expiresAt: number }>();

const requestSchema = z.object({
  action: z.enum(["request", "reset"]),
  email: z.string().trim().email(),
  token: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid recovery request" }, { status: 400 });
    }

    const db = await readEcosystemDb();
    const email = parsed.data.email.toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (parsed.data.action === "request") {
      // Never leak account existence in message; return dev token only for local verification
      if (user) {
        const token = crypto.randomBytes(16).toString("hex");
        recoveryTokens.set(token, { email, expiresAt: Date.now() + 1000 * 60 * 30 });
        await appendAuditLog(db, {
          actorId: user.id,
          actorRole: user.role,
          action: "password_recovery_requested",
          entityType: "user",
          entityId: user.id,
        });
        await writeEcosystemDb(db);
        return NextResponse.json({
          ok: true,
          message: "If an account exists for that email, recovery instructions have been issued.",
          previewToken: process.env.NODE_ENV !== "production" ? token : undefined,
        });
      }
      return NextResponse.json({
        ok: true,
        message: "If an account exists for that email, recovery instructions have been issued.",
      });
    }

    const token = parsed.data.token;
    const newPassword = parsed.data.newPassword;
    if (!token || !newPassword) {
      return NextResponse.json({ error: "Token and new password are required" }, { status: 400 });
    }

    const entry = recoveryTokens.get(token);
    if (!entry || entry.email !== email || Date.now() > entry.expiresAt || !user) {
      return NextResponse.json({ error: "Invalid or expired recovery token" }, { status: 400 });
    }

    user.passwordHash = hashPassword(newPassword);
    recoveryTokens.delete(token);
    await appendAuditLog(db, {
      actorId: user.id,
      actorRole: user.role,
      action: "password_reset_completed",
      entityType: "user",
      entityId: user.id,
    });
    await writeEcosystemDb(db);

    return NextResponse.json({ ok: true, message: "Password updated. You may now sign in." });
  } catch {
    return NextResponse.json({ error: "Unable to process password recovery" }, { status: 500 });
  }
}
