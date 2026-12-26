import { listRows, updateRow } from "@/lib/control/store";
import type { Job } from "@/lib/control/jobs";
import type { ShelfId, ShelfItem } from "@/data/van-shop";

/** What the van carries: one shared list until there's more than one van. */
export interface StockItem {
  name: string;
  code: string;
  /** Price fitted, as quoted to customers. */
  pence: number;
  quantity: number;
  /** Shows as running low at or under this. 0 turns the warning off. */
  lowAt: number;
  /** Set when it's also sold to take away. Puts it on the website while there's any left. */
  shelf?: ShelfId;
  /** A line for customers. For food, this carries the allergens. */
  about?: string;
  /** What the last one cost us, before VAT. Set when an order arrives. */
  costPence?: number;
  supplierId?: string;
}

/** Empty until the table is ready, so a job sheet always opens. */
export const listStock = async () => (await listRows<StockItem>("stock").catch(() => [])).sort((a, b) => a.data.name.localeCompare(b.data.name));

/** What customers can ask for: on a shelf, and in the van now. */
export const listShelf = async (): Promise<ShelfItem[]> =>
  (await listStock()).flatMap(({ id, data: s }) => (s.shelf && s.quantity > 0 ? [{ id, name: s.name, about: s.about ?? "", pence: s.pence, shelf: s.shelf }] : []));

export const isLow = (s: StockItem) => s.quantity <= 0 || (s.lowAt > 0 && s.quantity <= s.lowAt);

export const VAN_ITEMS = [
  "Tyres and wheels",
  "Lights and indicators",
  "Mirrors and glass",
  "Oil, coolant and screenwash",
  "Brakes and warning lights",
  "Doors and locks",
  "Tools and stock strapped down",
  "Workshop power and lights",
  "First aid kit and extinguisher",
] as const;

export interface VanCheck {
  date: string;
  staffId: string;
  who: string;
  van: string;
  mileage: number;
  problems: string[];
  note: string;
  at: string;
  sorted?: { who: string; at: string };
}

export const vanCheckId = (date: string, staffId: string) => `${date}_${staffId}`;

/** Counts approved parts off the stock list. Call once, when a visit is finished. */
export async function countOffStock(job: Job) {
  for (const part of job.parts) {
    if (part.status === "approved" && part.stockId) {
      await updateRow<StockItem>("stock", part.stockId, (s) => ({ ...s, quantity: Math.max(0, s.quantity - 1) }));
    }
  }
}

/** Someone's other visits that day which run into this one, so nobody is sent to two places at once. */
export function clashes(jobs: Job[], job: Pick<Job, "reference" | "date" | "minutes"> & { time: string; assignedTo?: string }): Job[] {
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const start = mins(job.time);
  return jobs.filter((j) => {
    if (!job.assignedTo || j.assignedTo !== job.assignedTo || j.reference === job.reference || j.date !== job.date || !j.time) return false;
    if (j.status !== "confirmed" && j.status !== "in_progress") return false;
    return mins(j.time) < start + job.minutes && start < mins(j.time) + j.minutes;
  });
}
