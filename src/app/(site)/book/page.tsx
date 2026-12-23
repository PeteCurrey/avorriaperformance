import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import { Photo, Steps, WRAP } from "@/components/content/Blocks";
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
      <PageHero photo="torque" size="short" title="Book a visit" intro="Tell us where the bike is and what it needs. The price updates as you go." />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
      <BookingFlow
        initialServiceSlug={service}
        initialPostcode={postcode?.slice(0, 10)}
        registeredBikes={registeredBikes}
        entitlementSummary={entitlementSummary}
      />
      </div>
      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <Photo id="vanDriveway" className="aspect-[3/2] self-start" />
          <div>
            <h2 className="font-display mb-6 text-3xl">What happens next</h2>
            <Steps
              items={[
                { title: "We check the day", body: "We group visits by area, then confirm your day and time by email or phone." },
                { title: "We come to you", body: "Leave us a parking space. The van has its own power, light and tools." },
                { title: "You approve any parts", body: "You see the reading and the price first. Nothing is fitted without a yes." },
                { title: "You get the record", body: "What we measured, what we did and what's due next." },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  );
}
