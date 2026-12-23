import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/control/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getAvailability());
}
