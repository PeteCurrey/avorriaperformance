"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { acceptClientLink, makeClientLink, MIN_CLIENT_PASSWORD, signInClient } from "@/lib/control/clients";
import { signIn } from "@/lib/control/staff";
import { ControlUnavailableError } from "@/lib/control/store";
import { notifyClientLink } from "@/lib/notify";
import { checkRateLimit } from "@/lib/rate-limit";
import { isDemoMode } from "@/lib/runtime-mode";
import { SITE_URL } from "@/lib/site";

export interface Result {
  ok?: string;
  error?: string;
  link?: string;
}

async function attempt(name: string, limit: number, work: () => Promise<Result>): Promise<Result> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`${name}:${ip}`, isDemoMode() ? 1000 : limit, 5 * 60_000).allowed) return { error: "Too many tries. Wait five minutes." };
  try {
    return await work();
  } catch (error) {
    if (error instanceof ControlUnavailableError || (error instanceof Error && error.message.includes("AVORRIA_AUTH_SECRET"))) {
      console.error("Sign-in isn't set up yet");
      if (name === "staff-auth") {
        return { error: error instanceof ControlUnavailableError ? "The staff database isn't ready. Run migration 0013 in Supabase, then try again." : "AVORRIA_AUTH_SECRET is missing from the hosting settings, so nobody can sign in yet." };
      }
      return { error: "Sign-in isn't switched on yet. You can still book, and we'll email your visit details." };
    }
    throw error;
  }
}

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email.").max(200);

export async function clientSignInAction(_: Result, form: FormData): Promise<Result> {
  const result = await attempt("client-auth", 10, () => signInClient(String(form.get("email") ?? "").slice(0, 200), String(form.get("password") ?? "").slice(0, 200)));
  if (result.error) return result;
  redirect("/account");
}

export async function staffSignInAction(area: "engineer" | "admin", _: Result, form: FormData): Promise<Result> {
  const result = await attempt("staff-auth", 10, () => signIn(String(form.get("email") ?? "").slice(0, 200), String(form.get("password") ?? "").slice(0, 200)));
  if (result.error) return result;
  // Each area checks what the person can do and moves them to the right one.
  redirect(area === "engineer" ? "/engineer" : "/admin");
}

/** Opening an account and resetting a password are the same step, so this never says who has one. */
export async function clientLinkAction(_: Result, form: FormData): Promise<Result> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: email.error.issues[0].message };
  return attempt("client-link", 5, async () => {
    const link = await makeClientLink(email.data, { force: isDemoMode() });
    const ok = "Check your inbox. We've sent a link to that address, and it lasts a day.";
    if (!link) return { ok };
    if (isDemoMode()) return { ok: "Emails aren't sent from this computer, so here's the link.", link: link.path };
    const sent = await notifyClientLink(email.data, `${SITE_URL}${link.path}`, link.isNew);
    return sent ? { ok } : { error: "We couldn't send the email just now. Send us a message and we'll sort out your account." };
  });
}

const passwordSchema = z.object({
  token: z.string().min(40, "This link isn't complete. Open it again from the email.").max(200),
  name: z.string().trim().max(120).optional(),
  password: z.string().min(MIN_CLIENT_PASSWORD, `Use at least ${MIN_CLIENT_PASSWORD} characters.`).max(200),
});

export async function clientPasswordAction(_: Result, form: FormData): Promise<Result> {
  const parsed = passwordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { token, name, password } = parsed.data;
  const result = await attempt("client-auth", 10, () => acceptClientLink(token, { name, password }));
  if (result.error) return result;
  redirect("/account");
}
