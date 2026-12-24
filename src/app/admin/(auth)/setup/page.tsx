import type { Metadata } from "next";
import Link from "next/link";
import { setupAction } from "@/app/admin/(auth)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { MIN_PASSWORD, needsFirstOwner } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Set up the owner" };

export default async function SetupPage() {
  const first = await needsFirstOwner().catch(() => null);
  if (first !== true) {
    return (
      <>
        <h1 className="font-display text-3xl">{first === null ? "Not ready yet" : "Already set up"}</h1>
        <p className="mt-4 text-muted">{first === null ? "Run migration 0013 in Supabase, then come back to this page." : "The owner account exists."}</p>
        {first === false && <Link href="/login?as=admin" className="btn btn-primary mt-6">Sign in</Link>}
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-3xl">Set up the owner</h1>
      <p className="mt-3 text-muted">The setup code is the AVORRIA_ADMIN_SETUP_CODE you chose in your hosting settings. This page works once.</p>
      <ActionForm action={setupAction} className="mt-6 space-y-5">
        <div><label htmlFor="code" className="mono-label">Setup code</label><input id="code" name="code" type="password" required autoComplete="off" className="field mt-2" /></div>
        <div><label htmlFor="name" className="mono-label">Your name</label><input id="name" name="name" required autoComplete="name" className="field mt-2" /></div>
        <div><label htmlFor="email" className="mono-label">Email</label><input id="email" name="email" type="email" required autoComplete="username" className="field mt-2" /></div>
        <div><label htmlFor="password" className="mono-label">Password, {MIN_PASSWORD} characters or more</label><input id="password" name="password" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" className="field mt-2" /></div>
        <SubmitButton>Create owner account</SubmitButton>
      </ActionForm>
    </>
  );
}
