import type { Metadata } from "next";
import { addEventAction, bannerAction, eventAction, reviewStatusAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import type { EventRecord, ReviewRecord } from "@/lib/control/content";
import { getSettings } from "@/lib/control/settings";
import { requireStaff } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Website" };

export default async function SitePage() {
  await requireStaff("site");
  const [{ banner }, events, reviews] = await Promise.all([getSettings(), listRows<EventRecord>("events"), listRows<ReviewRecord>("reviews")]);
  return (
    <>
      <Title sub="Changes here go live as soon as you save.">Website</Title>
      <div className="grid gap-6">
        <Box title="Message across the top">
          <ActionForm action={bannerAction} className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Labelled id="banner-text" label="Message"><input id="banner-text" name="text" maxLength={140} defaultValue={banner.text} className="field" /></Labelled>
            <Labelled id="banner-href" label="Link to a page (optional)"><input id="banner-href" name="href" defaultValue={banner.href} placeholder="/events" className="field" /></Labelled>
            <label className="flex items-center gap-3"><input type="checkbox" name="on" defaultChecked={banner.on} className="h-5 w-5 accent-[var(--accent)]" /> Show it</label>
            <div className="sm:col-span-2"><SubmitButton>Save message</SubmitButton></div>
          </ActionForm>
        </Box>

        <Box title="Reviews">
          <p className="mb-4 text-muted">Customers can leave one on their visit page once the work is done. Published reviews show on the home page.</p>
          {reviews.length === 0 && <Empty>No reviews yet.</Empty>}
          <ul>
            {reviews.map((r) => (
              <li key={r.id} className="grid gap-4 border-t border-line py-4 lg:grid-cols-[1fr_auto]">
                <div><p className="whitespace-pre-line">"{r.data.quote}"</p><p className="mt-1 text-sm text-muted">{r.data.name}, {r.data.area}. Visit {r.data.jobReference}. {r.data.published ? "On the site" : "Not on the site"}</p></div>
                <div className="flex gap-2">
                  <ActionForm action={reviewStatusAction.bind(null, r.id)}><SubmitButton kind="outline" name="do" value={r.data.published ? "hide" : "show"}>{r.data.published ? "Hide" : "Publish"}</SubmitButton></ActionForm>
                  <ActionForm action={reviewStatusAction.bind(null, r.id)} confirm="Delete this review for good?"><SubmitButton kind="outline" name="do" value="delete">Delete</SubmitButton></ActionForm>
                </div>
              </li>
            ))}
          </ul>
        </Box>

        <Box title="Events">
          <ul className="mb-6">
            {events.length === 0 && <Empty>No events yet.</Empty>}
            {events.map((e) => (
              <li key={e.id} className="grid gap-4 border-t border-line py-4 lg:grid-cols-[1fr_auto]">
                <div><p>{e.data.title}</p><p className="text-sm text-muted">{niceDate(e.data.date)}, {e.data.place}. {e.data.published ? "On the site" : "Hidden"}</p></div>
                <div className="flex gap-2">
                  <ActionForm action={eventAction.bind(null, e.id)}><SubmitButton kind="outline" name="do" value={e.data.published ? "hide" : "show"}>{e.data.published ? "Hide" : "Show"}</SubmitButton></ActionForm>
                  <ActionForm action={eventAction.bind(null, e.id)} confirm={`Delete ${e.data.title} for good?`}><SubmitButton kind="outline" name="do" value="delete">Delete</SubmitButton></ActionForm>
                </div>
              </li>
            ))}
          </ul>
          <h3 className="font-display mb-4 text-lg">Add an event</h3>
          <ActionForm action={addEventAction} reset className="grid gap-4 sm:grid-cols-2">
            <Labelled id="ev-title" label="Name"><input id="ev-title" name="title" required maxLength={100} className="field" /></Labelled>
            <Labelled id="ev-place" label="Where"><input id="ev-place" name="place" required maxLength={140} className="field" /></Labelled>
            <Labelled id="ev-date" label="Day"><input id="ev-date" name="date" type="date" required className="field" /></Labelled>
            <Labelled id="ev-time" label="Time"><input id="ev-time" name="time" maxLength={40} placeholder="10:00 to 14:00" className="field" /></Labelled>
            <Labelled id="ev-places" label="Places (0 for no limit)"><input id="ev-places" name="places" type="number" min={0} defaultValue={0} className="field" /></Labelled>
            <Labelled id="ev-price" label="Price (£, blank if free)"><input id="ev-price" name="price" inputMode="decimal" className="field" /></Labelled>
            <div className="sm:col-span-2"><Labelled id="ev-about" label="What happens"><textarea id="ev-about" name="about" required rows={3} maxLength={800} className="field" /></Labelled></div>
            <div><SubmitButton>Add event</SubmitButton></div>
          </ActionForm>
        </Box>
      </div>
    </>
  );
}
