import { NextRequest, NextResponse } from "next/server";
import { listJobs } from "@/lib/control/jobs";
import { getMoney, postRegular } from "@/lib/control/money";
import { ALL_PERMISSIONS } from "@/lib/control/permissions";
import { today } from "@/lib/control/settings";
import { signalsFor } from "@/lib/control/signals";
import { safeEqual } from "@/lib/control/staff";
import { notifyMorning } from "@/lib/notify";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Run each morning by Cloudflare. Records regular costs, and emails the owner the day ahead if they've asked for it. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  const day = today();
  const costs = await postRegular(day);
  if (!(await getMoney()).morningEmail) return NextResponse.json({ costs, emailed: false });
  const visits = (await listJobs()).filter((j) => j.date === day && j.status === "confirmed").length;
  const signals = await signalsFor({ id: "", name: "", email: "", role: "owner", permissions: ALL_PERMISSIONS }, day);
  // No customer names, which stay behind the login.
  const emailed = await notifyMorning(day, [["Visits today", String(visits)], ...signals.slice(0, 12).map((s): [string, string] => [["", "Now", "Today", "Soon"][s.level], s.text])]);
  return NextResponse.json({ costs, emailed });
}
