import { NextRequest, NextResponse } from "next/server";
import { commercialEnquirySchema } from "@/lib/validation";
import { createCommercialEnquiryRecord } from "@/lib/store";
import { IntakeUnavailableError } from "@/lib/intake";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = commercialEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const record = await createCommercialEnquiryRecord(parsed.data);

    return NextResponse.json(
      {
        reference: record.reference,
        status: record.status,
        message:
          "Commercial enquiry received. A member of our operations team will review your fleet scope and respond.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof IntakeUnavailableError) {
      return NextResponse.json(
        {
          error:
            "We couldn't save your request, so it has not reached us. Please try again shortly.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Unable to process enquiry. Please try again." },
      { status: 500 },
    );
  }
}
