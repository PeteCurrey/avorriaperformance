"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { acceptInvite, createFirstOwner, endSession, logActivity, MIN_PASSWORD, signIn } from "@/lib/control/staff";
import { ControlUnavailableError } from "@/lib/control/store";
import { checkRateLimit } from "@/lib/rate-limit";

interface Result {
  ok?: string;
  error?: string;
}

async function attempt(work: () => Promise<Result>): Promise<Result> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`staff-auth:${ip}`, 10, 5 * 60_000).allowed) return { error: "Too many tries. Wait five minutes." };
  try {
    return await work();
  } catch (error) {
    if (error instanceof ControlUnavailableError) return { error: "The database isn't ready. Run migration 0013 in Supabase, then try again." };
    if (error instanceof Error && error.message.includes("AVORRIA_AUTH_SECRET")) return { error: "AVORRIA_AUTH_SECRET is missing from the hosting settings, so nobody can sign in yet." };
    throw error;
  }
}

const password = z.string().min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`).max(200);

export async function signInAction(_: Result, form: FormData): Promise<Result> {
  const email = String(form.get("email") ?? "").slice(0, 200);
  const result = await attempt(() => signIn(email, String(form.get("password") ?? "").slice(0, 200)));
  if (result.error) return result;
  redirect("/admin");
}

export async function setupAction(_: Result, form: FormData): Promise<Result> {
  const parsed = z
    .object({ code: z.string().min(1, "Enter the setup code.").max(200), name: z.string().trim().min(2, "Enter your name.").max(80), email: z.string().trim().email("Enter a valid email."), password })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await attempt(() => createFirstOwner(parsed.data));
  if (result.error) return result;
  await logActivity(parsed.data.name, "Set up the first owner account");
  redirect("/admin");
}

export async function joinAction(_: Result, form: FormData): Promise<Result> {
  const parsed = z.object({ token: z.string().min(20, "This link isn't complete.").max(100), password }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await attempt(() => acceptInvite(parsed.data.token, parsed.data.password));
  if (result.error) return result;
  redirect("/admin");
}

export async function signOutAction() {
  await endSession();
  redirect("/admin/login");
}
