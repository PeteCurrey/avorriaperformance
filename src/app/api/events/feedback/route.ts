import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";

const feedbackSchema = z.object({
  eventId: z.string().min(2),
  rating: z.number().int().min(1).max(5),
  comments: z.string().trim().max(1000).optional(),
  technicalIssueNoted: z.string().trim().max(500).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback payload" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const event = db.events.find((e) => e.id === parsed.data.eventId);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  db.eventFeedback = db.eventFeedback ?? [];
  const feedback = {
    id: `evf-${crypto.randomBytes(4).toString("hex")}`,
    eventId: event.id,
    userId: session.userId,
    rating: parsed.data.rating,
    comments: parsed.data.comments,
    technicalIssueNoted: parsed.data.technicalIssueNoted,
    createdAt: new Date().toISOString(),
  };
  db.eventFeedback.push(feedback);

  await appendAuditLog(db, {
    actorId: session.userId,
    actorRole: session.role,
    action: "event_feedback_submitted",
    entityType: "event",
    entityId: event.id,
  });
  await writeEcosystemDb(db);

  return NextResponse.json({ feedback }, { status: 201 });
}
