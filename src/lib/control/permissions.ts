export const PERMISSIONS = {
  jobs_own: "Work on jobs given to them",
  jobs_all: "Manage every booking, the diary, stock and the van",
  customers: "See customers and their history",
  enquiries: "Answer enquiries and messages, and read chats",
  reports: "See income figures",
  money: "Manage quotes, invoices, costs and suppliers",
  site: "Change the website and its settings",
  team: "Add staff and set what they can do",
} as const;

export type Permission = keyof typeof PERMISSIONS;
export type StaffRole = "owner" | "manager" | "technician";

export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const ROLES: Record<StaffRole, { label: string; about: string; permissions: Permission[] }> = {
  owner: { label: "Owner", about: "Everything, always.", permissions: ALL_PERMISSIONS },
  manager: { label: "Manager", about: "Runs the diary, customers, money and website.", permissions: ["jobs_own", "jobs_all", "customers", "enquiries", "reports", "money", "site"] },
  technician: { label: "Engineer", about: "Sees and works on their own jobs, from the engineer dashboard.", permissions: ["jobs_own"] },
};
