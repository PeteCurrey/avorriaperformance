import { redirect } from "next/navigation";
import { signOutAction } from "@/app/admin/(auth)/actions";
import { Shell } from "@/components/dash/Shell";
import { listJobs } from "@/lib/control/jobs";
import { ROLES } from "@/lib/control/permissions";
import { unreadForTeam, type ClientRecord } from "@/lib/control/clients";
import { can, homeFor, requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import type { Task } from "@/lib/control/office";
import { today } from "@/lib/control/settings";
import { listIntake } from "@/lib/intake";

export default async function DeskLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const staff = await requireStaff();
  if (homeFor(staff) === "/engineer") redirect("/engineer");
  const [jobs, enquiries, clients, tasks] = await Promise.all([
    can(staff, "jobs_all") ? listJobs().catch(() => []) : [],
    can(staff, "enquiries") ? listIntake("enquiry").catch(() => []) : [],
    can(staff, "enquiries") ? listRows<ClientRecord>("clients").catch(() => []) : [],
    listRows<Task>("tasks").catch(() => []),
  ]);
  const see = { jobs: can(staff, "jobs_all"), talk: can(staff, "enquiries"), money: can(staff, "money"), site: can(staff, "site"), team: can(staff, "team") };
  const [work, people, money, business] = ["Work", "Customers", "Money", "Business"];
  const links = [
    { href: "/admin", label: "Today" },
    { href: "/admin/ask", label: "Ask Morgan" },
    { href: "/admin/tasks", label: "Tasks", count: tasks.filter((t) => !t.data.done && t.data.due && t.data.due <= today() && (!t.data.owner || t.data.owner === staff.id)).length },
    { href: "/admin/jobs", group: work, label: see.jobs ? "Visits" : "My visits", count: jobs.filter((j) => j.status === "new" || j.request).length },
    { href: "/admin/diary", group: work, label: "Diary" },
    see.jobs && { href: "/admin/reminders", group: work, label: "Service offers" },
    see.jobs && { href: "/admin/stock", group: work, label: "Stock and vans" },
    see.money && { href: "/admin/orders", group: work, label: "Orders" },
    can(staff, "customers") && { href: "/admin/customers", group: people, label: "Customers" },
    (see.talk || see.money) && { href: "/admin/sales", group: people, label: "Sales" },
    see.talk && { href: "/admin/enquiries", group: people, label: "Enquiries", count: enquiries.filter((e) => e.status === "new").length },
    see.talk && { href: "/admin/messages", group: people, label: "Messages", count: clients.filter((c) => unreadForTeam(c.data)).length },
    see.talk && { href: "/admin/chats", group: people, label: "Chats" },
    see.money && { href: "/admin/money", group: money, label: "Profit and VAT" },
    see.money && { href: "/admin/invoices", group: money, label: "Invoices" },
    see.money && { href: "/admin/costs", group: money, label: "Costs" },
    see.jobs && { href: "/admin/gifts", group: money, label: "Gift cards" },
    can(staff, "reports") && { href: "/admin/reports", group: money, label: "Figures" },
    see.jobs && { href: "/admin/renewals", group: business, label: "Renewals" },
    see.team && { href: "/admin/team", group: business, label: "Team" },
    see.team && { href: "/admin/activity", group: business, label: "Activity" },
    see.site && { href: "/admin/readers", group: business, label: "Card readers" },
    see.site && { href: "/admin/site", group: business, label: "Website" },
    see.site && { href: "/admin/settings", group: business, label: "Settings" },
    { href: "/admin/me", group: business, label: "My details" },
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
