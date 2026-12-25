/** Why a day can't be booked, or null if it can. Used by the form, the chat and the server. */
export function dayProblem(date: string, a: { firstDate: string; sundays: boolean; unavailable: string[] }): string | null {
  const d = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(d.getTime())) return "Pick a day.";
  if (date < a.firstDate) return `The earliest day we can do is ${niceDate(a.firstDate)}.`;
  if (!a.sundays && d.getUTCDay() === 0) return "We don't work Sundays. Pick another day.";
  if (a.unavailable.includes(date)) return "That day is full. Pick another.";
  return null;
}

/** Which part of the day an arrival time falls in. */
export const windowOf = (time: string) => (time < "11:30" ? "morning" : time < "14:30" ? "midday" : "afternoon") as "morning" | "midday" | "afternoon";

export function niceDate(iso: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" }).replace(",", "");
}

export const WINDOW_LABEL: Record<string, string> = {
  morning: "Morning (08:30 to 11:30)",
  midday: "Midday (11:30 to 14:30)",
  afternoon: "Afternoon (14:30 to 17:30)",
};
