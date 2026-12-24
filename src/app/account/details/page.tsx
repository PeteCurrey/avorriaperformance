import type { Metadata } from "next";
import Link from "next/link";
import { clientPasswordChangeAction, closeAccountAction, remindersAction, saveDetailsAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { jobsForEmail } from "@/lib/control/jobs";
import { remindersOff } from "@/lib/control/reminders";
import { MIN_CLIENT_PASSWORD, requireClient } from "@/lib/control/clients";

export const metadata: Metadata = { title: "Details" };

export default async function DetailsPage() {
  const c = await requireClient();
  const [stopped, [latest]] = await Promise.all([remindersOff(c.email).catch(() => false), jobsForEmail(c.email)]);
  // Someone who booked before we asked, or said no, doesn't get them either.
  const off = stopped || Boolean(latest && latest.reminders !== true);
  return (
    <>
      <Title sub={`You sign in with ${c.email}. To change it, send us a message.`}>Details</Title>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Box title="You and where the bikes are" className="self-start">
          <ActionForm action={saveDetailsAction} className="grid gap-4 sm:grid-cols-2">
            <Labelled id="name" label="Name"><input id="name" name="name" required maxLength={120} autoComplete="name" defaultValue={c.name} className="field" /></Labelled>
            <Labelled id="phone" label="Phone"><input id="phone" name="phone" type="tel" maxLength={30} autoComplete="tel" defaultValue={c.phone} className="field" /></Labelled>
            <div className="sm:col-span-2"><Labelled id="company" label="Business or club (optional)" hint="Shown on your receipts."><input id="company" name="company" maxLength={120} autoComplete="organization" defaultValue={c.company} className="field" /></Labelled></div>
            <div className="sm:col-span-2"><Labelled id="address" label="Usual address, and where to park"><input id="address" name="address" maxLength={200} autoComplete="street-address" defaultValue={c.address} className="field" /></Labelled></div>
            <Labelled id="postcode" label="Postcode"><input id="postcode" name="postcode" maxLength={8} autoComplete="postal-code" defaultValue={c.postcode} className="field" /></Labelled>
            <Labelled id="place" label="Place"><select id="place" name="place" defaultValue={c.place} className="field"><option value="home">Home</option><option value="workplace">Work</option><option value="other">Somewhere else</option></select></Labelled>
            <div><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
        </Box>
        <div className="grid content-start gap-6">
          <Box title="Change your password">
            <ActionForm action={clientPasswordChangeAction} reset className="grid gap-4">
              <Labelled id="current" label="Current password"><input id="current" name="current" type="password" required autoComplete="current-password" className="field" /></Labelled>
              <Labelled id="next" label="New password" hint={`At least ${MIN_CLIENT_PASSWORD} characters.`}><input id="next" name="next" type="password" required minLength={MIN_CLIENT_PASSWORD} autoComplete="new-password" className="field" /></Labelled>
              <div><SubmitButton kind="outline">Change password</SubmitButton></div>
            </ActionForm>
          </Box>
          <Box title="Service reminders">
            <p className="text-muted">{off ? "Off. We won't email you when a bike is due." : "When a bike is due, we email you a day we're nearby and a set price."}</p>
            <ActionForm action={remindersAction} className="mt-4"><SubmitButton kind="outline" name="on" value={off ? "yes" : "no"}>{off ? "Turn them on" : "Turn them off"}</SubmitButton></ActionForm>
          </Box>
          <Box title="Your data">
            <p className="text-muted">Download everything we hold on your account, or close it. <Link href="/privacy" className="text-ink underline underline-offset-4">Privacy</Link></p>
            <a download href="/account/export?type=data" className="btn btn-outline mt-4">Download my data</a>
            <details className="mt-4 border-t border-line pt-2">
              <summary className="min-h-11 cursor-pointer py-2 text-muted underline underline-offset-4">Close my account</summary>
              <p className="my-3">This deletes your login, saved bikes and messages for good. We keep records of past visits for tax and the guarantee.</p>
              <ActionForm action={closeAccountAction} confirm="Close your account? This can't be undone." className="grid gap-4">
                <Labelled id="close-password" label="Your password"><input id="close-password" name="password" type="password" required autoComplete="current-password" className="field" /></Labelled>
                <div><SubmitButton kind="outline">Close my account</SubmitButton></div>
              </ActionForm>
            </details>
          </Box>
        </div>
      </div>
    </>
  );
}
