import { sha } from "@/lib/control/staff";
import { deleteRow, getRow, putRow } from "@/lib/control/store";

/** Who has asked not to be reminded about servicing. Kept by email, because most customers have no account. */
const key = (email: string) => sha(email.trim().toLowerCase());

export const remindersOff = async (email: string) => Boolean(await getRow("optouts", key(email)));

export const setReminders = (email: string, on: boolean) => (on ? deleteRow("optouts", key(email)) : putRow("optouts", key(email), { at: new Date().toISOString() }));

export const reminderKey = key;
