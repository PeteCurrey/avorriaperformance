import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { getUserEntitlementSummary, VerifiedEntitlementSummary } from "@/lib/entitlements";

export const metadata: Metadata = {
  title: "Book a Service",
  description:
    "Check your postcode, calculate an indicative quote and request a mobile bicycle service appointment with Avorria.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const session = await getCurrentSession();
  let registeredBikes: Array<{
    passportId: string;
    make: string;
    model: string;
    bicycleType: string;
  }> = [];
  let entitlementSummary: VerifiedEntitlementSummary | null = null;

  if (session) {
    const db = await readEcosystemDb();
    registeredBikes = db.passports
      .filter((p) => p.ownerId === session.userId && p.registrationStatus !== "draft")
      .map((p) => ({
        passportId: p.passportId,
        make: p.make,
        model: p.model,
        bicycleType: p.bicycleType,
      }));
    entitlementSummary = getUserEntitlementSummary(db, session.userId);
  }

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs items={[{ label: "Book" }]} />

      <div className="max-w-3xl space-y-4 pb-12 border-b border-[#3A3E40] mb-12">
        <p className="mono-label text-[#89917A]">Appointment Request &amp; Quotation</p>
        <h1 className="font-editorial text-4xl sm:text-5xl text-[#F4F4F0]">
          Book your mobile workshop visit.
        </h1>
        <p className="text-[#A7AAA5] leading-relaxed">
          Enter your postcode to verify coverage, select your bicycle (or link a registered Bike
          Passport), and request a preferred arrival window.
        </p>
      </div>

      <BookingFlow
        initialServiceSlug={service}
        registeredBikes={registeredBikes}
        entitlementSummary={entitlementSummary}
      />
    </div>
  );
}
