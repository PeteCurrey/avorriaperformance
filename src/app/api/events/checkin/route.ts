import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import { checkInTicketByCode } from "@/lib/events/service";

const checkinSchema = z.object({
  ticketCode: z.string().trim().min(5).max(40),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = checkinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket code" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const res = checkInTicketByCode(db, {
    ticketCode: parsed.data.ticketCode,
    actorUserId: session.userId,
    actorRole: session.role,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.statusCode });
  }

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "event_ticket_checked_in",
    entityType: "event_registration",
    entityId: res.registration!.id,
    metadata: { ticketCode: parsed.data.ticketCode },
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ registration: res.registration });
}
