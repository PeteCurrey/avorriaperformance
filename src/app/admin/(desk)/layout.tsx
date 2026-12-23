import Link from "next/link";
import { signOutAction } from "@/app/admin/(auth)/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { listJobs } from "@/lib/control/jobs";
import { ROLES } from "@/lib/control/permissions";
import { can, requireStaff } from "@/lib/control/staff";
import { listIntake } from "@/lib/intake";

export default async function DeskLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await requireStaff();
  const [jobs, enquiries] = await Promise.all([
    can(staff, "jobs_all") ? listJobs().catch(() => []) : [],
    can(staff, "enquiries") ? listIntake("enquiry").catch(() => []) : [],
  ]);
  const links = [
    { href: "/admin", label: "Today" },
    { href: "/admin/jobs", label: can(staff, "jobs_all") ? "Visits" : "My visits", count: jobs.filter((j) => j.status === "new" || j.request).length },
    { href: "/admin/diary", label: "Diary" },
    can(staff, "customers") && { href: "/admin/customers", label: "Customers" },
    can(staff, "enquiries") && { href: "/admin/enquiries", label: "Enquiries", count: enquiries.filter((e) => e.status === "new").length },
    can(staff, "enquiries") && { href: "/admin/chats", label: "Chats" },
    can(staff, "reports") && { href: "/admin/reports", label: "Figures" },
    can(staff, "site") && { href: "/admin/site", label: "Website" },
    can(staff, "site") && { href: "/admin/settings", label: "Settings" },
    can(staff, "team") && { href: "/admin/team", label: "Team" },
    can(staff, "team") && { href: "/admin/activity", label: "Activity" },
  ].filter((l) => l !== false);

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="theme-dark bg-panel px-5 py-5 lg:min-h-screen">
        <div className="lg:sticky lg:top-6">
          <div className="mb-5 flex items-center justify-between gap-4 lg:mb-8 lg:block">
            <Link href="/admin" aria-label="Admin home"><AvorriaWordmark className="h-[18px]" /></Link>
            <Link href="/" className="text-sm text-muted hover:text-ink lg:mt-3 lg:block">See the website</Link>
          </div>
          <AdminNav links={links} />
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm lg:mt-8 lg:block">
            <p>{staff.name}<span className="block text-muted">{ROLES[staff.role].label}</span></p>
            <form action={signOutAction}><button type="submit" className="min-h-11 text-muted underline underline-offset-4 hover:text-ink">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
