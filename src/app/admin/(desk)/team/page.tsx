import type { Metadata } from "next";
import { addStaffAction, updateStaffAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Labelled, Title } from "@/components/admin/ui";
import { ALL_PERMISSIONS, PERMISSIONS, ROLES, type StaffRole } from "@/lib/control/permissions";
import { can, permissionsOf, requireStaff, type StaffRecord } from "@/lib/control/staff";
import { listRows } from "@/lib/control/store";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireStaff("team");
  const team = (await listRows<StaffRecord>("staff")).sort((a, b) => Number(b.data.active) - Number(a.data.active) || a.data.name.localeCompare(b.data.name));
  const roles = (Object.keys(ROLES) as StaffRole[]).filter((r) => me.role === "owner" || r !== "owner");
  return (
    <>
      <Title sub="Who can sign in, and what each person can see and do.">Team</Title>
      <div className="grid gap-6">
        <Box title="Add someone">
          <ActionForm action={addStaffAction} reset className="grid gap-4 sm:grid-cols-3">
            <Labelled id="new-name" label="Name"><input id="new-name" name="name" required maxLength={80} className="field" /></Labelled>
            <Labelled id="new-email" label="Email"><input id="new-email" name="email" type="email" required className="field" /></Labelled>
            <Labelled id="new-role" label="Role"><select id="new-role" name="role" defaultValue="technician" className="field">{roles.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}</select></Labelled>
            <div className="sm:col-span-3"><SubmitButton>Add and send a password link</SubmitButton></div>
          </ActionForm>
          <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-3">{roles.map((r) => <div key={r}><dt>{ROLES[r].label}</dt><dd className="text-muted">{ROLES[r].about}</dd></div>)}</dl>
        </Box>
        {team.map(({ id, data }) => {
          const has = permissionsOf(data);
          const locked = id === me.id || (data.role === "owner" && me.role !== "owner");
          return (
            <Box key={id} title={data.name} className={data.active ? "" : "opacity-75"}>
              <p className="-mt-3 mb-4 text-muted">{data.email}. {ROLES[data.role].label}. {!data.active ? "Access is off." : !data.passwordHash ? "Hasn't chosen a password yet." : data.lastLoginAt ? `Last signed in ${new Date(data.lastLoginAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/London" })}.` : "Hasn't signed in yet."}</p>
              {locked ? <p className="text-sm text-muted">{id === me.id ? "This is you. Another owner has to change your access." : "Only an owner can change this account."}</p> : (
                <ActionForm action={updateStaffAction.bind(null, id)} className="grid gap-4">
                  <div className="max-w-xs"><Labelled id={`role-${id}`} label="Role" hint="Changing the role resets the ticks below."><select id={`role-${id}`} name="role" defaultValue={data.role} className="field">{roles.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}</select></Labelled></div>
                  <fieldset key={`${data.role}:${has.join()}`} className="grid sm:grid-cols-2">
                    <legend className="mono-label mb-1">Can do</legend>
                    {ALL_PERMISSIONS.map((p) => <label key={p} className="flex min-h-11 items-center gap-3"><input type="checkbox" name="permission" value={p} defaultChecked={has.includes(p)} disabled={data.role === "owner" || !can(me, p)} className="h-5 w-5 shrink-0 accent-[var(--accent)]" /> {PERMISSIONS[p]}</label>)}
                  </fieldset>
                  <div className="flex flex-wrap gap-3">
                    <SubmitButton name="do" value="save">Save</SubmitButton>
                    {data.active && <SubmitButton kind="outline" name="do" value="invite">{data.passwordHash ? "Send a password reset" : "Send the link again"}</SubmitButton>}
                    <SubmitButton kind="outline" name="do" value={data.active ? "off" : "on"}>{data.active ? "Turn off access" : "Turn access back on"}</SubmitButton>
                  </div>
                </ActionForm>
              )}
            </Box>
          );
        })}
      </div>
    </>
  );
}
