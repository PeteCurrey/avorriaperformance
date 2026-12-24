import { Navigation, Phone } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { moveVisitAction, onMyWayAction } from "@/app/admin/(desk)/actions";
import { mapLink, type Job } from "@/lib/control/jobs";

const clock = (iso: string, plus = 0) => new Date(Date.parse(iso) + plus * 60_000).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

/** The one thing to do next on a visit, in big buttons for a phone in one hand. */
export function VisitSteps({ job }: { job: Job }) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <a href={mapLink(job)} target="_blank" rel="noreferrer" className="btn btn-outline"><Navigation className="h-5 w-5" aria-hidden="true" /> Directions</a>
        <a href={`tel:${job.customer.phone.replace(/[^+\d]/g, "")}`} className="btn btn-outline"><Phone className="h-5 w-5" aria-hidden="true" /> Call</a>
      </div>
      {job.status === "confirmed" && !job.onWay && (
        <ActionForm action={onMyWayAction.bind(null, job.reference)} className="flex flex-wrap items-end gap-3">
          <div className="w-32">
            <label htmlFor={`minutes-${job.reference}`} className="mono-label">Minutes away</label>
            <select id={`minutes-${job.reference}`} name="minutes" defaultValue="20" className="field mt-2">{[10, 15, 20, 30, 45, 60].map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <SubmitButton>I'm on my way</SubmitButton>
        </ActionForm>
      )}
      {job.onWay && <p>You set off at {clock(job.onWay.at)}. They're expecting you about {clock(job.onWay.at, job.onWay.minutes)}.</p>}
      {job.status === "confirmed" && <ActionForm action={moveVisitAction.bind(null, job.reference)}><SubmitButton kind={job.onWay ? "primary" : "outline"} name="to" value="in_progress">Start work</SubmitButton></ActionForm>}
      {job.status === "in_progress" && <ActionForm action={moveVisitAction.bind(null, job.reference)}><SubmitButton name="to" value="done">Finish and tell the customer</SubmitButton></ActionForm>}
    </div>
  );
}
