import { listRows, type Row } from "@/lib/control/store";
import { today } from "@/lib/control/settings";

export interface EventRecord {
  title: string;
  date: string;
  time: string;
  place: string;
  about: string;
  /** 0 means we haven't set a limit. */
  places: number;
  price: number;
  published: boolean;
}

export interface ReviewRecord {
  quote: string;
  name: string;
  area: string;
  jobReference: string;
  published: boolean;
}

/** Public pages still load if the database is unreachable. They just show nothing here. */
async function safely<T>(collection: "events" | "reviews"): Promise<Row<T>[]> {
  try {
    return await listRows<T>(collection);
  } catch {
    return [];
  }
}

export async function upcomingEvents() {
  const day = today();
  return (await safely<EventRecord>("events")).filter((e) => e.data.published && e.data.date >= day).sort((a, b) => a.data.date.localeCompare(b.data.date));
}

/** Only from customers who left one on their own visit page after the work was done. */
export const publishedReviews = async () => (await safely<ReviewRecord>("reviews")).filter((r) => r.data.published).slice(0, 6);
