import { askTimeOffAction, cancelTimeOffAction, staffPasswordAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Labelled } from "@/components/admin/ui";
import { today } from "@/lib/control/settings";
import { MIN_PASSWORD, type Staff, type StaffRecord } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";
import { niceDate } from "@/lib/dates";

const SAYS = { asked: "Waiting for the office", approved: "Approved", declined: "Declined" };

/** Time off and password, the same for everyone on the team. */
export async function StaffDetails({ staff }: { staff: Staff }) {
  const me = await getRow<StaffRecord>("staff", staff.id);
  const off = (me?.data.timeOff ?? []).filter((t) => t.to >= today()).sort((a, b) => a.from.localeCompare(b.from));
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Box title="Time off">
        {off.length > 0 && (
          <ul className="mb-5">
            {off.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3">
                <span>{niceDate(t.from)}{t.to !== t.from && ` to ${niceDate(t.to)}`}<span className="block text-sm text-muted">{SAYS[t.status]}{t.note && `. ${t.note}`}</span></span>
                <ActionForm action={cancelTimeOffAction.bind(null, t.id)} confirm="Take this time off away?"><SubmitButton kind="outline">Remove</SubmitButton></ActionForm>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={askTimeOffAction} reset className="grid gap-4 sm:grid-cols-2">
          <Labelled id="from" label="First day"><input id="from" name="from" type="date" min={today()} required className="field" /></Labelled>
          <Labelled id="to" label="Last day"><input id="to" name="to" type="date" min={today()} required className="field" /></Labelled>
          <div className="sm:col-span-2"><Labelled id="off-note" label="Note (optional)"><input id="off-note" name="note" maxLength={200} className="field" /></Labelled></div>
          <div><SubmitButton>Ask for time off</SubmitButton></div>
        </ActionForm>
      </Box>
      <Box title="Change your password">
        <p className="mb-4 text-muted">You sign in with {staff.email}.</p>
        <ActionForm action={staffPasswordAction} reset className="grid gap-4">
          <Labelled id="current" label="Current password"><input id="current" name="current" type="password" required autoComplete="current-password" className="field" /></Labelled>
          <Labelled id="next" label="New password" hint={`At least ${MIN_PASSWORD} characters.`}><input id="next" name="next" type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" className="field" /></Labelled>
          <div><SubmitButton>Change password</SubmitButton></div>
        </ActionForm>
      </Box>
    </div>
  );
}
