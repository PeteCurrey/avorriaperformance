import type { Metadata } from "next";
import { phoneBookingAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { PhoneBookingFields } from "@/components/admin/PhoneBooking";
import { HandoverFields } from "@/components/booking/HandoverFields";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { KEY_TERMS } from "@/data/terms";
import { addDays, today } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Phone booking" };

export default async function NewJobPage() {
  await requireStaff("jobs_all");
  return (
    <>
      <Title sub="For one bike. The customer gets the same email and visit page as if they'd booked online.">Add a phone booking</Title>
      <ActionForm action={phoneBookingAction} className="grid max-w-3xl gap-6">
        <Box title="The bike"><PhoneBookingFields /></Box>
        <Box title="The visit">
          <div className="grid gap-4 sm:grid-cols-2">
            <Labelled id="preferredDate" label="Day"><input id="preferredDate" name="preferredDate" type="date" required defaultValue={addDays(today(), 1)} className="field" /></Labelled>
            <Labelled id="preferredWindow" label="Time"><select id="preferredWindow" name="preferredWindow" className="field"><option value="morning">Morning</option><option value="midday">Midday</option><option value="afternoon">Afternoon</option></select></Labelled>
            <Labelled id="addressLine" label="Address and where to park"><input id="addressLine" name="addressLine" required minLength={4} maxLength={200} className="field" /></Labelled>
            <Labelled id="serviceLocation" label="Place"><select id="serviceLocation" name="serviceLocation" className="field"><option value="home">Home</option><option value="workplace">Work</option><option value="other">Somewhere else</option></select></Labelled>
          </div>
          <div className="mt-4"><HandoverFields /></div>
        </Box>
        <Box title="The customer">
          <div className="grid gap-4 sm:grid-cols-2">
            <Labelled id="customerName" label="Name"><input id="customerName" name="customerName" required minLength={2} className="field" /></Labelled>
            <Labelled id="customerPhone" label="Phone"><input id="customerPhone" name="customerPhone" type="tel" required minLength={7} className="field" /></Labelled>
            <Labelled id="customerEmail" label="Email"><input id="customerEmail" name="customerEmail" type="email" required className="field" /></Labelled>
          </div>
          <div className="mt-4"><Labelled id="additionalNotes" label="Notes"><textarea id="additionalNotes" name="additionalNotes" rows={3} maxLength={1200} className="field" /></Labelled></div>
        </Box>
        <Box title="Read these to the customer">
          <dl className="space-y-3">{KEY_TERMS.map((t) => <div key={t.title}><dt>{t.title}</dt><dd className="text-muted">{t.body}</dd></div>)}</dl>
          <label className="mt-5 flex gap-3"><input type="checkbox" name="agreed" required className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" /><span>They agreed to these, and asked us to start inside the 14 days if the visit falls in them.</span></label>
          <label className="mt-3 flex gap-3"><input type="checkbox" name="noReminders" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" /><span>They don't want an email when the bike is next due. Ask them.</span></label>
        </Box>
        <div><SubmitButton>Save booking</SubmitButton></div>
      </ActionForm>
    </>
  );
}
