import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { saveIntake } from "@/lib/intake";
import { notifyCareInterest } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/client-ip";
import { ukPostcodeRegex } from "@/lib/validation";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  postcode: z.string().trim().regex(ukPostcodeRegex, "Enter a full UK postcode, like S10 3AB"),
  plan: z.enum(["avorria-plus", "avorria-performance", "unsure"]),
  bikes: z.coerce.number().int().min(1).max(20),
});

export async function POST(request: NextRequest) {
  if (!checkRateLimit(`care:${clientIp(request)}`, 6, 60_000).allowed) {
    return NextResponse.json({ error: "Too many attempts. Wait a minute and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const reference = `AV-CARE-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  try {
    await saveIntake("care_interest", reference, parsed.data);
    await notifyCareInterest(reference, parsed.data);
    return NextResponse.json({ reference }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "We couldn't save your details, so you're not on the list yet. Please try again shortly." },
      { status: 503 },
    );
  }
}
