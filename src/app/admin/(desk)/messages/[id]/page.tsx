import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readClientAction, replyToClientAction } from "@/app/admin/(desk)/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, JobRow, Title } from "@/components/admin/ui";
import { Thread } from "@/components/dash/Thread";
import { unreadForTeam, type ClientRecord } from "@/lib/control/clients";
import { jobsForEmail } from "@/lib/control/jobs";
import { can, requireStaff } from "@/lib/control/staff";
import { getRow } from "@/lib/control/store";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff("enquiries");
  const row = await getRow<ClientRecord>("clients", (await params).id);
  if (!row?.data.passwordHash) notFound();
  const c = row.data;
  const jobs = can(staff, "jobs_all") ? await jobsForEmail(c.email) : [];
  return (
    <>
      <p className="mb-2"><Link href="/admin/messages" className="text-muted underline underline-offset-4">Messages</Link></p>
      <Title sub={[c.company, c.email, c.phone].filter(Boolean).join(", ")}>{c.name}</Title>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Box>
          {c.messages.length ? <Thread messages={c.messages} mine="team" unread={unreadForTeam(c)} read={readClientAction.bind(null, row.id)} /> : <Empty>No messages yet.</Empty>}
          <ActionForm action={replyToClientAction.bind(null, row.id)} reset className="mt-6 grid gap-3">
            <label htmlFor="text" className="mono-label">Your reply</label>
            <textarea id="text" name="text" rows={4} required maxLength={2000} className="field" />
            <div><SubmitButton>Send</SubmitButton></div>
          </ActionForm>
        </Box>
        {can(staff, "jobs_all") && <Box title="Their visits" className="self-start">{jobs.length ? <ul>{jobs.slice(0, 10).map((j) => <JobRow key={j.reference} job={j} />)}</ul> : <Empty>None yet.</Empty>}</Box>}
      </div>
    </>
  );
}
