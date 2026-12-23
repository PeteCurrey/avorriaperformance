import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { triage } from "@/lib/ai/triage";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/client-ip";

export const maxDuration = 60;

const schema = z.object({
  description: z.string().trim().min(8, "Tell us a little more about the problem").max(1500),
  bikeType: z.string().trim().max(40).optional(),
  photo: z
    .object({
      mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      data: z.string().max(3_500_000, "That photo is too large").regex(/^[A-Za-z0-9+/=]+$/),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  if (!checkRateLimit(`triage:${clientIp(request)}`, 6, 60_000).allowed) {
    return NextResponse.json({ error: "That's a lot of questions. Wait a minute and try again." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  return NextResponse.json(await triage(parsed.data));
}
