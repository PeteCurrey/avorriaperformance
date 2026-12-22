import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { buildUnifiedCommercialReport } from "@/lib/intelligence/financial-engine";
import { runAiCommercialAnalyst } from "@/lib/intelligence/ai-analyst";

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json(
      { error: "Executive Commercial Intelligence requires Admin authorisation." },
      { status: 403 },
    );
  }

  const startDate = request.nextUrl.searchParams.get("startDate") ?? undefined;
  const endDate = request.nextUrl.searchParams.get("endDate") ?? undefined;
  const vatParam = request.nextUrl.searchParams.get("vatRate");
  const vatRatePercent = vatParam !== null ? Number(vatParam) : 20;

  const db = await readEcosystemDb();
  const report = buildUnifiedCommercialReport(db, {
    startDate,
    endDate,
    vatRatePercent: Number.isFinite(vatRatePercent) ? vatRatePercent : 20,
  });
  const analyst = runAiCommercialAnalyst(report);

  return NextResponse.json({ report, analyst });
}
