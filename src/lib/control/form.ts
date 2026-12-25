import { z } from "zod";
import { JobError } from "@/lib/control/jobs";
import { ControlUnavailableError } from "@/lib/control/store";
import { IntakeUnavailableError } from "@/lib/intake";

/** Shared by every admin form: read it, run it, and say plainly what went wrong. */
export interface Result {
  ok?: string;
  error?: string;
  link?: string;
}

export class Stop extends Error {}

export async function run(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Stop || error instanceof JobError) return { error: error.message };
    if (error instanceof ControlUnavailableError || error instanceof IntakeUnavailableError) return { error: "The database didn't answer, so nothing was saved. Try again." };
    throw error;
  }
}

export const pence = (label: string) =>
  z.string().trim().regex(/^£?\d{1,5}(\.\d{1,2})?$/, `${label} should be a price, like 34 or 34.50.`).transform((v) => Math.round(Number(v.replace("£", "")) * 100));

export function read<S extends z.ZodTypeAny>(schema: S, form: FormData): z.output<S> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) throw new Stop(parsed.error.issues[0].message);
  return parsed.data;
}

export const day = (label: string) => z.string().refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T12:00:00Z`).toISOString().startsWith(v), `Pick ${label}.`);
export const optionalDay = z.union([z.literal(""), day("a real date")]);
export const words = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters.`);
