import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/client-ip";
import { saveIntake } from "@/lib/intake";
import { notifyMessage } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  message: z.string().trim().min(10, "Tell us a little more").max(2000),
});

export async function POST(request: NextRequest) {
  if (!checkRateLimit(`contact:${clientIp(request)}`, 6, 60_000).allowed) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const reference = `AV-MSG-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  try {
    await saveIntake("enquiry", reference, { source: "contact", ...parsed.data });
    await notifyMessage(reference, parsed.data);
    return NextResponse.json({ reference }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "We couldn't save your message, so it hasn't reached us. Please try again shortly." },
      { status: 503 },
    );
  }
}
