import type { Metadata } from "next";
import Link from "next/link";
import { Photo, Steps, WRAP } from "@/components/content/Blocks";
import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { WorkshopDesk } from "@/components/desk/WorkshopDesk";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { getServiceBySlug, priceLabel } from "@/data/services";

export const metadata: Metadata = {
  title: "Ask the desk: what's wrong with my bike?",
  description:
    "Describe a noise, a fault or a worry about your bike. Get the likely causes, whether it's safe to ride, and the service and price that fixes it.",
  alternates: { canonical: "/ai-bike-doctor" },
};

const FAULTS = [
  { sign: "The brake lever pulls to the bar", slug: "brake-bleeding", cause: "Air in the line, or pads near the end.", check: "Pump the lever a few times. If it firms up, there's probably air in it." },
  { sign: "The chain skips under load", slug: "drivetrain", cause: "A worn chain, or a bent hanger.", check: "Lift the chain off the front of the chainring. A clear gap means it's worn." },
  { sign: "A creak when you pedal", slug: "essential-check", cause: "A dry bearing, seatpost or bolt.", check: "Stand up on the pedals. If it stops, look at the saddle and seatpost." },
  { sign: "The wheel wobbles", slug: "wheel-and-bearing", cause: "A loose or broken spoke.", check: "Squeeze the spokes in pairs. A slack one stands out." },
  { sign: "The fork feels harsh or dives", slug: "suspension", cause: "The air pressure has drifted, or the oil is old.", check: "Look for an oily ring on the stanchions, then check the pressure." },
  { sign: "The e-bike eats chains", slug: "e-bike", cause: "Motor torque and changing gear under power.", check: "Ease off the pedals for a moment as you shift. It helps a lot." },
];

const STOP = [
  "There's a crack, crease or bend in the frame, fork, bars or stem",
  "A brake doesn't stop the wheel, or it's leaking fluid",
  "A wheel is loose, or a spoke has snapped",
  "The battery is hot, swollen, damaged or smells odd. Move away from it and don't charge it",
];

export default async function AskTheDeskPage() {
  const session = await getCurrentSession();
  const passports = session
    ? (await readEcosystemDb()).passports.filter((p) => p.ownerId === session.userId)
    : [];

  return (
    <>
      <section className="theme-dark bg-panel">
        <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
          <h1 className="font-display max-w-3xl text-4xl sm:text-5xl">Tell us what the bike is doing</h1>
          <p className="mb-10 mt-4 max-w-2xl text-lg text-muted">
            You'll get the likely causes, a straight answer on whether to ride it, and the smallest
            service that puts it right.
          </p>
          <WorkshopDesk aiEnabled={isClaudeConfigured()} />
        </div>
      </section>

      <section>
        <div className={`${WRAP} py-16 lg:py-20`}>
          <h2 className="font-display text-3xl sm:text-4xl">Common faults, and a check you can do now</h2>
          <ul className="mt-8 grid gap-x-12 border-t border-ink lg:grid-cols-2">
            {FAULTS.map((f) => {
              const s = getServiceBySlug(f.slug)!;
              return (
                <li key={f.sign} className="border-b border-line py-6">
                  <h3 className="font-display text-xl">{f.sign}</h3>
                  <p className="mt-2"><span className="font-semibold">Usually:</span> {f.cause}</p>
                  <p className="mt-1 text-muted"><span className="font-semibold text-ink">Try this:</span> {f.check}</p>
                  <Link href={s.routePath} className="mt-3 inline-block font-semibold underline underline-offset-4">{s.name}, {priceLabel(s).toLowerCase()}</Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">Don't ride it if</h2>
            <ul className="mt-6">
              {STOP.map((x) => (
                <li key={x} className="border-t border-line py-4 text-lg">{x}</li>
              ))}
            </ul>
            <p className="mt-4 text-muted">Any one of these can fail without warning. Leave the bike where it is and we'll come to it.</p>
          </div>
          <Photo id="torque" className="aspect-[4/3] self-start" />
        </div>
      </section>

      <section className="border-t border-line bg-panel">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:gap-20 lg:py-20`}>
          <Photo id="brakes" className="aspect-[4/3] self-start" />
          <div>
            <h2 className="font-display mb-6 text-3xl sm:text-4xl">What the desk does, and doesn't</h2>
            <Steps
              items={[
                { title: "It gives you a first read", body: "The likely causes, in order, from what you've described. It hasn't seen the bike, so it can be wrong." },
                { title: "It suggests the smallest job", body: "If a £40 check would answer it, that's what it should point you to." },
                { title: "A person confirms it", body: "Your technician checks the fault in person before any work starts, and you approve any parts." },
              ]}
            />
          </div>
        </div>
      </section>

      {session && (
        <section className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12">
          <h2 className="font-display mb-8 text-3xl">Ask about one of your bikes</h2>
          <AiAssistantPanel passports={passports} authenticated />
        </section>
      )}
    </>
  );
}
