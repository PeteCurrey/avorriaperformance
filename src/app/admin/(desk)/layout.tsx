import { redirect } from "next/navigation";
import { signOutAction } from "@/app/admin/(auth)/actions";
import { Shell } from "@/components/dash/Shell";
import { listJobs } from "@/lib/control/jobs";
import { ROLES } from "@/lib/control/permissions";
import { unreadForTeam, type ClientRecord } from "@/lib/control/clients";
import { can, homeFor, requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { listIntake } from "@/lib/intake";

export default async function DeskLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await requireStaff();
  if (homeFor(staff) === "/engineer") redirect("/engineer");
  const [jobs, enquiries, clients] = await Promise.all([
    can(staff, "jobs_all") ? listJobs().catch(() => []) : [],
    can(staff, "enquiries") ? listIntake("enquiry").catch(() => []) : [],
    can(staff, "enquiries") ? listRows<ClientRecord>("clients").catch(() => []) : [],
  ]);
  const links = [
    { href: "/admin", label: "Today" },
    { href: "/admin/jobs", label: can(staff, "jobs_all") ? "Visits" : "My visits", count: jobs.filter((j) => j.status === "new" || j.request).length },
    { href: "/admin/diary", label: "Diary" },
    can(staff, "jobs_all") && { href: "/admin/reminders", label: "Service offers" },
    can(staff, "jobs_all") && { href: "/admin/gifts", label: "Gift cards" },
    can(staff, "customers") && { href: "/admin/customers", label: "Customers" },
    can(staff, "enquiries") && { href: "/admin/messages", label: "Messages", count: clients.filter((c) => unreadForTeam(c.data)).length },
    can(staff, "enquiries") && { href: "/admin/enquiries", label: "Enquiries", count: enquiries.filter((e) => e.status === "new").length },
    can(staff, "enquiries") && { href: "/admin/chats", label: "Chats" },
    can(staff, "jobs_all") && { href: "/admin/stock", label: "Stock and vans" },
    can(staff, "reports") && { href: "/admin/reports", label: "Figures" },
    can(staff, "site") && { href: "/admin/site", label: "Website" },
    can(staff, "site") && { href: "/admin/settings", label: "Settings" },
    can(staff, "team") && { href: "/admin/team", label: "Team" },
    can(staff, "team") && { href: "/admin/activity", label: "Activity" },
    { href: "/admin/me", label: "My details" },
  ].filter((l) => l !== false);

  return (
    <Shell
      name="Admin"
      person={staff.name}
      detail={ROLES[staff.role].label}
      also={[...(can(staff, "jobs_own") ? [{ href: "/engineer", label: "My run" }] : []), { href: "/", label: "See the website" }]}
      signOut={signOutAction}
      links={links}
    >
      {children}
    </Shell>
  );
}
