import type { Metadata } from "next";
import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { WorkshopDesk } from "@/components/desk/WorkshopDesk";
import { isClaudeConfigured } from "@/lib/ai/claude";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb } from "@/lib/ecosystem-store";

export const metadata: Metadata = {
  title: "Ask the desk: what's wrong with my bike?",
  description:
    "Describe a noise, a fault or a worry about your bike. Get the likely causes, whether it's safe to ride, and the service and price that fixes it.",
  alternates: { canonical: "/ai-bike-doctor" },
};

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

      {session && (
        <section className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12">
          <h2 className="font-display mb-8 text-3xl">Ask about one of your bikes</h2>
          <AiAssistantPanel passports={passports} authenticated />
        </section>
      )}
    </>
  );
}
