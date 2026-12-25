import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import Link from "next/link";
import { Photo, Steps, WRAP } from "@/components/content/Blocks";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { listShelf } from "@/lib/control/field";
import { currentClient, garage } from "@/lib/control/clients";
import { jobsForEmail, passportsForEmail } from "@/lib/control/jobs";

export const metadata: Metadata = {
  title: "Book a visit",
  description:
    "Check your postcode, see the price and request a visit from the Avorria Performance van.",
  alternates: { canonical: "/book" },
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; postcode?: string; bike?: string; day?: string; shop?: string }>;
}) {
  const { service, postcode, bike, day, shop } = await searchParams;
  const client = await currentClient().catch(() => null);
  const account = client && {
    name: client.name,
    email: client.email,
    phone: client.phone,
    address: client.address,
    postcode: client.postcode,
    place: client.place,
    bikes: await Promise.all([jobsForEmail(client.email), passportsForEmail(client.email)])
      .then(([jobs, passports]) => garage(client, jobs, passports))
      .then((bikes) => bikes.map(({ key, name, type, label, savedId }) => ({ key, name, type, label, savedId })))
      .catch(() => []),
  };

  return (
    <>
      <PageHero photo="torque" size="short" title="Book a visit" intro="Tell us where the bike is and what it needs. The price updates as you go." />
      <div className="mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:px-12 lg:pt-20">
      <p className="mb-8 text-muted">
        {client ? <>Signed in as {client.name}. We've filled in what you've saved.</> : <><Link href="/login?as=client" className="text-ink underline underline-offset-4">Sign in</Link> to fill in your details, or carry on without an account.</>}
      </p>
      <BookingFlow
        initialServiceSlug={service}
        initialPostcode={postcode?.slice(0, 10)}
        account={account}
        bikeKey={bike}
        shelf={await listShelf()}
        initialShelfId={shop}
        initialDate={day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined}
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
