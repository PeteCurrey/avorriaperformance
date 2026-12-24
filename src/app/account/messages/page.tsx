import type { Metadata } from "next";
import { readMessagesAction, sendMessageAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Title } from "@/components/admin/ui";
import { Thread } from "@/components/dash/Thread";
import { requireClient, unreadForClient } from "@/lib/control/clients";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const client = await requireClient();
  return (
    <>
      <Title sub="These go to a person on our team, and we'll reply here.">Messages</Title>
      <Box className="max-w-3xl">
        {client.messages.length > 0 && <div className="mb-6"><Thread messages={client.messages} mine="client" unread={unreadForClient(client)} read={readMessagesAction} /></div>}
        <ActionForm action={sendMessageAction} reset className="grid gap-3">
          <label htmlFor="text" className="mono-label">{client.messages.length ? "Your message" : "What can we help with?"}</label>
          <textarea id="text" name="text" rows={4} required maxLength={2000} className="field" />
          <div><SubmitButton>Send</SubmitButton></div>
        </ActionForm>
      </Box>
    </>
  );
}
