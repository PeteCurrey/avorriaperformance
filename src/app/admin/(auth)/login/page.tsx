import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signInAction } from "@/app/admin/(auth)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { currentStaff, needsFirstOwner } from "@/lib/control/staff";
import { isDemoMode } from "@/lib/runtime-mode";

export const metadata: Metadata = { title: "Sign in" };

export default async function StaffLoginPage() {
  const signedIn = await currentStaff().catch(() => null);
  if (signedIn) redirect("/admin");
  const first = await needsFirstOwner().catch(() => null);
  return (
    <>
      <h1 className="font-display text-3xl">Staff sign in</h1>
      {first === null && <p className="mt-4 border-l-4 border-red-500 pl-3">The staff database isn't ready. Run migration 0013 in Supabase first.</p>}
      {first && <p className="mt-4 text-muted">No one has an account yet. <Link href="/admin/setup" className="text-ink underline">Set up the owner</Link></p>}
      <ActionForm action={signInAction} className="mt-6 space-y-5">
        <div><label htmlFor="email" className="mono-label">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field mt-2" /></div>
        <div><label htmlFor="password" className="mono-label">Password</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field mt-2" /></div>
        <SubmitButton>Sign in</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-sm text-muted">Forgotten it? Ask an owner to send you a new link.</p>
      {isDemoMode() && <p className="mt-3 text-sm text-muted">On this computer you can try owner@demo.test, manager@demo.test or technician@demo.test. The password is in src/lib/control/staff.ts.</p>}
    </>
  );
}
