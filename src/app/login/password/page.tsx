import type { Metadata } from "next";
import { clientPasswordAction } from "@/app/login/actions";
import AuthLayout from "@/app/admin/(auth)/layout";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { TokenFromHash } from "@/components/admin/TokenFromHash";
import { MIN_CLIENT_PASSWORD } from "@/lib/control/clients";

export const metadata: Metadata = { title: "Choose your password", referrer: "same-origin", robots: { index: false } };

export default async function ClientPasswordPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const isNew = (await searchParams).new === "1";
  return (
    <AuthLayout>
      <h1 className="font-display text-3xl">{isNew ? "Open your account" : "Choose a new password"}</h1>
      <p className="mt-3 text-muted">At least {MIN_CLIENT_PASSWORD} characters. A few random words work well.</p>
      <ActionForm action={clientPasswordAction} className="mt-6 space-y-5">
        <TokenFromHash />
        {isNew && <div><label htmlFor="name" className="mono-label">Your name</label><input id="name" name="name" required minLength={2} maxLength={120} autoComplete="name" className="field mt-2" /></div>}
        <div><label htmlFor="password" className="mono-label">Password</label><input id="password" name="password" type="password" required minLength={MIN_CLIENT_PASSWORD} autoComplete="new-password" className="field mt-2" /></div>
        <SubmitButton waits>Save and sign in</SubmitButton>
      </ActionForm>
    </AuthLayout>
  );
}
