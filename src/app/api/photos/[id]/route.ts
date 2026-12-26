import { NextRequest } from "next/server";
import { currentClient } from "@/lib/control/clients";
import type { Fault } from "@/lib/control/fleet";
import { getJob, getJobByLink } from "@/lib/control/jobs";
import { can, currentStaff } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";

const missing = () => new Response("Not found", { status: 404 });

const jpegResponse = (jpeg: string) =>
  new Response(new Uint8Array(Buffer.from(jpeg, "base64")), {
    headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" },
  });

/** A rider's photo of a fault, for the bike's owner and the team on its visit. */
async function faultPhoto(id: string, faultId: string) {
  const fault = (await getRow<Fault>("faults", faultId))?.data;
  if (fault?.photoId !== id) return missing();
  const staff = await currentStaff();
  const allowed = staff
    ? can(staff, "jobs_all") || Boolean(fault.jobRef && (await getJob(fault.jobRef))?.assignedTo === staff.id)
    : (await currentClient())?.id === fault.clientId;
  if (!allowed) return missing();
  const photo = await getRow<{ fault: string; jpeg: string }>("photos", id);
  return photo?.data.fault === faultId ? jpegResponse(photo.data.jpeg) : missing();
}

/** Visit photos, for the team on that visit, the client it belongs to, or anyone holding its private link. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const faultId = request.nextUrl.searchParams.get("fault");
    if (faultId) return await faultPhoto(id, faultId);
    if (request.nextUrl.searchParams.has("cost")) {
      const staff = await currentStaff();
      const receipt = staff && can(staff, "money") ? await getRow<{ cost?: boolean; jpeg: string }>("photos", id) : null;
      return receipt?.data.cost ? jpegResponse(receipt.data.jpeg) : missing();
    }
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
    return jpegResponse(photo.data.jpeg);
  } catch {
    return missing();
  }
}
