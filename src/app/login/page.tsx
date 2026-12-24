import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginGateway, type Area } from "@/components/dash/LoginGateway";
import { currentClient } from "@/lib/control/clients";
import { currentStaff, homeFor, needsFirstOwner } from "@/lib/control/staff";
import { isDemoMode } from "@/lib/runtime-mode";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

const AREAS: Area[] = ["client", "engineer", "admin"];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ as?: string; new?: string }> }) {
  const query = await searchParams;
  const area = AREAS.find((a) => a === query.as);
  const [client, staff] = await Promise.all([currentClient().catch(() => null), currentStaff().catch(() => null)]);
  if (client && area !== "engineer" && area !== "admin") redirect("/account");
  if (staff && area !== "client") redirect(area === "engineer" ? "/engineer" : homeFor(staff));
  const setup = area === "admin" && (await needsFirstOwner().catch(() => false));
  return <LoginGateway initial={area} creating={query.new === "1"} setup={setup} demo={isDemoMode()} />;
}
