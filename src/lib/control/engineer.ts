import { redirect } from "next/navigation";
import { byTime, type Job } from "@/lib/control/jobs";
import { can, currentStaff, type Staff } from "@/lib/control/staff";
import { listRowsBy } from "@/lib/control/store";

export async function requireEngineer(): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/login?as=engineer");
  if (!can(staff, "jobs_own") && !can(staff, "jobs_all")) redirect("/admin?denied=1");
  return staff;
}

/** Only the visits given to this person, whoever they are. Managers see everyone's in /admin. */
export const visitsFor = async (staff: Staff): Promise<Job[]> =>
  (await listRowsBy<Job>("jobs", ["assignedTo"], staff.id)).map((r) => r.data).filter((j) => j.status !== "cancelled" && j.status !== "new").sort(byTime);

/** Google Maps takes a list of stops in one link, so the whole run opens at once. */
export function routeLink(jobs: Job[]): string | null {
  if (jobs.length < 2) return null;
  const stops = jobs.slice(0, 9).map((j) => encodeURIComponent(`${j.address}, ${j.postcode}`));
  return `https://www.google.com/maps/dir/?api=1&destination=${stops.at(-1)}&waypoints=${stops.slice(0, -1).join("%7C")}&travelmode=driving`;
}

export const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr${minutes % 60 ? ` ${minutes % 60} min` : ""}`);
