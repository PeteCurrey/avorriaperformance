import type { Metadata } from "next";
import { PageHead } from "@/components/layout/PageHead";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { getUserEntitlementSummary, VerifiedEntitlementSummary } from "@/lib/entitlements";

export const metadata: Metadata = {
  title: "Book a visit",
  description:
    "Check your postcode, see the price and request a visit from the Avorria Performance van.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; postcode?: string }>;
}) {
  const { service, postcode } = await searchParams;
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
    <>
      <PageHead title="Book a visit" intro="Tell us where the bike is and what it needs. The price updates as you go." />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 sm:px-8 lg:px-12">
      <BookingFlow
        initialServiceSlug={service}
        initialPostcode={postcode?.slice(0, 10)}
        registeredBikes={registeredBikes}
        entitlementSummary={entitlementSummary}
      />
      </div>
    </>
  );
}
