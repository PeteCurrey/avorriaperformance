import type { Metadata } from "next";
import { bookingRulesAction, businessAction, chatSettingsAction, growthSettingsAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { siteChecks } from "@/lib/control/checks";
import { getSettings } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "Settings" };

const Tick = ({ name, on, children }: { name: string; on: boolean; children: React.ReactNode }) => (
  <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name={name} defaultChecked={on} className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> {children}</label>
);

export default async function SettingsPage() {
  await requireStaff("site");
  const [{ business, bookings, chat, growth }, checks] = await Promise.all([getSettings(), siteChecks()]);
  return (
    <>
      <Title>Settings</Title>
      <div className="grid gap-6">
        <Box title="Taking bookings">
          <ActionForm action={bookingRulesAction} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Tick name="paused" on={bookings.paused}>Pause online booking, on the form and in the chat</Tick><Tick name="sundays" on={bookings.sundays}>Take bookings for Sundays</Tick></div>
            <div className="sm:col-span-2"><Labelled id="pausedMessage" label="What customers see while it's paused"><input id="pausedMessage" name="pausedMessage" maxLength={240} defaultValue={bookings.pausedMessage} className="field" /></Labelled></div>
            <Labelled id="noticeDays" label="Days' notice you need"><input id="noticeDays" name="noticeDays" type="number" min={1} max={60} defaultValue={bookings.noticeDays} className="field" /></Labelled>
            <Labelled id="maxVisitsPerDay" label="Most visits in a day" hint="0 for no limit. A full day can't be picked."><input id="maxVisitsPerDay" name="maxVisitsPerDay" type="number" min={0} max={50} defaultValue={bookings.maxVisitsPerDay} className="field" /></Labelled>
            <div className="sm:col-span-2"><Labelled id="closedDates" label="Days you're closed" hint="One per line, like 2027-04-02."><textarea id="closedDates" name="closedDates" rows={4} defaultValue={bookings.closedDates.join("\n")} className="field" /></Labelled></div>
            <div className="border-t border-line pt-4 sm:col-span-2">
              <Tick name="times" on={bookings.times}>Offer real arrival times from the diary</Tick>
              <p className="text-sm text-muted">Off asks for morning, midday or afternoon.</p>
              <Tick name="autoConfirm" on={bookings.autoConfirm}>Confirm a visit straight away when someone picks a free time</Tick>
              <p className="text-sm text-muted">Only inside the areas you cover. Leave it off to check each one yourself.</p>
            </div>
            <Labelled id="opens" label="First arrival"><input id="opens" name="opens" type="time" required defaultValue={bookings.opens} className="field" /></Labelled>
            <Labelled id="closes" label="Finished by"><input id="closes" name="closes" type="time" required defaultValue={bookings.closes} className="field" /></Labelled>
            <Labelled id="gap" label="Minutes between visits" hint="For driving and packing up."><input id="gap" name="gap" type="number" min={0} max={180} defaultValue={bookings.gap} className="field" /></Labelled>
            <Labelled id="vans" label="Vans on the road" hint="Never offers more visits at once than there are engineers in that day."><input id="vans" name="vans" type="number" min={1} max={50} defaultValue={bookings.vans} className="field" /></Labelled>
            <div><SubmitButton>Save booking rules</SubmitButton></div>
          </ActionForm>
        </Box>

        <Box title="Street Days and service offers">
          <ActionForm action={growthSettingsAction} className="grid gap-4">
            <div><Tick name="streetDays" on={growth.streetDays}>Take off call-out and travel when a neighbour books the same day</Tick></div>
            <Labelled id="maxNeighbours" label="Most neighbours on one day"><input id="maxNeighbours" name="maxNeighbours" type="number" min={1} max={20} defaultValue={growth.maxNeighbours} className="field max-w-40" /></Labelled>
            <div><Tick name="autoOffers" on={growth.autoOffers}>Send service offers by themselves each morning, up to 10 a day</Tick><p className="text-sm text-muted">Only to customers who agreed to reminders, and only for a day we're already nearby. Needs email and CRON_SECRET set up.</p></div>
            <div><SubmitButton>Save</SubmitButton></div>
          </ActionForm>
        </Box>

        <Box title="Booking assistant">
          <ActionForm action={chatSettingsAction} className="grid gap-4">
            <div><Tick name="on" on={chat.on}>Show the chat on the website</Tick><Tick name="upsell" on={chat.upsell}>Let it suggest one worthwhile add-on</Tick></div>
            <Labelled id="chat-name" label="Name" hint="Always shown as an AI assistant, so nobody thinks they're talking to a person."><input id="chat-name" name="name" required maxLength={20} defaultValue={chat.name} className="field max-w-60" /></Labelled>
            <Labelled id="greeting" label="First message"><textarea id="greeting" name="greeting" rows={2} maxLength={300} defaultValue={chat.greeting} className="field" /></Labelled>
            <Labelled id="facts" label="Extra facts it should know" hint="Only write what's true: it will repeat this to customers. Used when AI is on."><textarea id="facts" name="facts" rows={4} maxLength={3000} defaultValue={chat.facts} className="field" /></Labelled>
            <Labelled id="dailyLimit" label="Most AI replies in a day" hint="After this it uses the built-in answers, so the cost can't run away."><input id="dailyLimit" name="dailyLimit" type="number" min={0} max={5000} defaultValue={chat.dailyLimit} className="field max-w-40" /></Labelled>
            <div><SubmitButton>Save assistant</SubmitButton></div>
          </ActionForm>
        </Box>

        <Box title="Business details">
          <p className="mb-4 text-muted">These show in the footer and on the contact page. Blank ones stay hidden.</p>
          <ActionForm action={businessAction} className="grid gap-4 sm:grid-cols-2">
            <Labelled id="legalName" label="Registered or trading name"><input id="legalName" name="legalName" maxLength={120} defaultValue={business.legalName} className="field" /></Labelled>
            <Labelled id="companyNumber" label="Company number"><input id="companyNumber" name="companyNumber" maxLength={8} defaultValue={business.companyNumber} className="field" /></Labelled>
            <div className="sm:col-span-2"><Labelled id="address" label="Address"><input id="address" name="address" maxLength={200} defaultValue={business.address} className="field" /></Labelled></div>
            <Labelled id="phone" label="Phone"><input id="phone" name="phone" type="tel" defaultValue={business.phone} className="field" /></Labelled>
            <Labelled id="email" label="Email"><input id="email" name="email" type="email" defaultValue={business.email} className="field" /></Labelled>
            <div><SubmitButton>Save details</SubmitButton></div>
          </ActionForm>
        </Box>

        <Box title="What's switched on">
          <ul>{checks.map((c) => <li key={c.name} className="border-t border-line py-3"><span className="flex justify-between gap-4"><span>{c.name}</span><span className={c.ok ? "text-accent" : ""}>{c.ok ? "Yes" : "Not yet"}</span></span>{!c.ok && <span className="block text-sm text-muted">{c.fix}</span>}</li>)}</ul>
        </Box>
      </div>
    </>
  );
}
