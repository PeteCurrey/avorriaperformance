import type { Metadata } from "next";
import { signOutAction } from "@/app/admin/(auth)/actions";
import { Shell } from "@/components/dash/Shell";
import { ROLES } from "@/lib/control/permissions";
import { homeFor } from "@/lib/control/staff";
import { requireEngineer, visitsFor } from "@/lib/control/engineer";
import { today } from "@/lib/control/settings";

export const metadata: Metadata = { title: { default: "Engineer", template: "%s | Avorria engineer" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EngineerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await requireEngineer();
  const jobs = await visitsFor(staff).catch(() => []);
  return (
    <Shell
      name="Engineer"
      person={staff.name}
      detail={ROLES[staff.role].label}
      also={[...(homeFor(staff) === "/admin" ? [{ href: "/admin", label: "Go to admin" }] : []), { href: "/", label: "See the website" }]}
      signOut={signOutAction}
      links={[
        { href: "/engineer", label: "Today", count: jobs.filter((j) => j.date === today() && j.status === "confirmed").length },
        { href: "/engineer/week", label: "My visits" },
        { href: "/engineer/stock", label: "Stock" },
        { href: "/engineer/van", label: "Van check" },
        { href: "/engineer/me", label: "My details" },
      ]}
    >
      {children}
    </Shell>
  );
}
