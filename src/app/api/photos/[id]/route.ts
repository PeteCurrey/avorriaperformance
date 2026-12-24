import { NextRequest } from "next/server";
import { currentClient } from "@/lib/control/clients";
import { getJob, getJobByLink } from "@/lib/control/jobs";
import { can, currentStaff } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";

const missing = () => new Response("Not found", { status: 404 });

/** Visit photos, for the team on that visit, the client it belongs to, or anyone holding its private link. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const visit = request.nextUrl.searchParams.get("visit");
    const reference = request.nextUrl.searchParams.get("job");
    const job = visit ? await getJobByLink(visit) : reference ? await getJob(reference) : null;
    if (!job?.photos?.some((p) => p.id === id)) return missing();
    if (!visit) {
      const staff = await currentStaff();
      const allowed = staff ? can(staff, "jobs_all") || job.assignedTo === staff.id : (await currentClient())?.email === job.customer.email;
      if (!allowed) return missing();
    }
    const photo = await getRow<{ job: string; jpeg: string }>("photos", id);
    if (photo?.data.job !== job.reference) return missing();
    return new Response(new Uint8Array(Buffer.from(photo.data.jpeg, "base64")), {
      headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return missing();
  }
}
