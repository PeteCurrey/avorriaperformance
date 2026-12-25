import { cache } from "react";
import { getRow, listRows } from "@/lib/control/store";
import type { Job } from "@/lib/control/jobs";

export interface SiteSettings {
  business: { legalName: string; companyNumber: string; address: string; phone: string; email: string };
  banner: { on: boolean; text: string; href: string };
  bookings: { paused: boolean; pausedMessage: string; noticeDays: number; sundays: boolean; maxVisitsPerDay: number; closedDates: string[];
    /** Offer real arrival times. Off asks for a part of the day. */
    times: boolean; opens: string; closes: string; gap: number; vans: number;
    /** Confirm a visit the moment someone books a free time. */
    autoConfirm: boolean };
  chat: { on: boolean; name: string; greeting: string; upsell: boolean; facts: string; dailyLimit: number };
  growth: { streetDays: boolean; maxNeighbours: number; autoOffers: boolean };
}

export const DEFAULT_SETTINGS: SiteSettings = {
  business: { legalName: "", companyNumber: "", address: "", phone: "", email: "" },
  banner: { on: false, text: "", href: "" },
  bookings: {
    paused: false,
    pausedMessage: "We're not taking new bookings online just now. Send us a message and we'll come back to you.",
    noticeDays: 1,
    sundays: false,
    maxVisitsPerDay: 0,
    closedDates: [],
    times: true,
    opens: "08:30",
    closes: "17:30",
    gap: 30,
    vans: 1,
    autoConfirm: false,
  },
  chat: {
    on: true,
    name: "Robin",
    greeting: "Hi, I'm Robin. What's the bike up to? Tell me what it needs and I'll price it and get you booked in.",
    upsell: true,
    facts: "",
    dailyLimit: 300,
  },
  growth: { streetDays: true, maxNeighbours: 4, autoOffers: false },
};

/** Falls back to the defaults if the database is unreachable, so the public site always loads. */
export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const saved = (await getRow<Partial<SiteSettings>>("settings", "site"))?.data ?? {};
    return {
      business: { ...DEFAULT_SETTINGS.business, ...saved.business },
      banner: { ...DEFAULT_SETTINGS.banner, ...saved.banner },
      bookings: { ...DEFAULT_SETTINGS.bookings, ...saved.bookings },
      chat: { ...DEFAULT_SETTINGS.chat, ...saved.chat },
      growth: { ...DEFAULT_SETTINGS.growth, ...saved.growth },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export interface Availability {
  paused: boolean;
  pausedMessage: string;
  firstDate: string;
  sundays: boolean;
  /** Closed days and days that are already full. */
  unavailable: string[];
}

export async function getAvailability(): Promise<Availability> {
  const { bookings } = await getSettings();
  let full: string[] = [];
  if (bookings.maxVisitsPerDay > 0) {
    try {
      const count = new Map<string, number>();
      for (const { data } of await listRows<Job>("jobs")) {
        if (data.status !== "cancelled") count.set(data.date, (count.get(data.date) ?? 0) + 1);
      }
      full = [...count].filter(([, n]) => n >= bookings.maxVisitsPerDay).map(([date]) => date);
    } catch {
      // The day is only a request until we confirm it, so carry on without the count.
    }
  }
  return {
    paused: bookings.paused,
    pausedMessage: bookings.pausedMessage,
    firstDate: addDays(today(), bookings.noticeDays),
    sundays: bookings.sundays,
    unavailable: [...bookings.closedDates, ...full],
  };
}
