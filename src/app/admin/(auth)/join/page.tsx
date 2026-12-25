import type { Metadata } from "next";
import { joinAction } from "@/app/admin/(auth)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { TokenFromHash } from "@/components/admin/TokenFromHash";
import { MIN_PASSWORD } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Choose your password", referrer: "same-origin" };

export default function JoinPage() {
  return (
    <>
      <h1 className="font-display text-3xl">Choose your password</h1>
      <p className="mt-3 text-muted">At least {MIN_PASSWORD} characters. A few random words work well.</p>
      <ActionForm action={joinAction} className="mt-6 space-y-5">
        <TokenFromHash />
        <div><label htmlFor="password" className="mono-label">New password</label><input id="password" name="password" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" className="field mt-2" /></div>
        <SubmitButton waits>Save and sign in</SubmitButton>
      </ActionForm>
    </>
  );
}
