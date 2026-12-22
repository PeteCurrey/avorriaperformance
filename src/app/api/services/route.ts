import { NextResponse } from "next/server";
import { getPublishedServices } from "@/data/services";

export async function GET() {
  return NextResponse.json({
    services: getPublishedServices(),
    currency: "GBP",
    pricingNote: "Indicative launch assumptions; parts and additional work require customer approval.",
  });
}
