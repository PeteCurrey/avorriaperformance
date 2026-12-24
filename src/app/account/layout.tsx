import type { Metadata } from "next";
import { clientSignOutAction } from "@/app/account/actions";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Shell } from "@/components/dash/Shell";
import { clientArea } from "@/lib/control/client-area";
import { unreadForClient } from "@/lib/control/clients";
import { getSettings } from "@/lib/control/settings";

export const metadata: Metadata = { title: { default: "Your account", template: "%s | Your Avorria account" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [{ client, toAnswer }, { chat }] = await Promise.all([clientArea(), getSettings()]);
  return (
    <>
      <Shell
        name="Your account"
        person={client.name}
        detail={client.company || client.email}
        also={[{ href: "/", label: "See the website" }]}
        signOut={clientSignOutAction}
        links={[
          { href: "/account", label: "Overview" },
          { href: "/account/visits", label: "Visits", count: toAnswer.length },
          { href: "/account/bikes", label: "Bikes" },
          { href: "/account/payments", label: "Payments" },
          { href: "/account/messages", label: "Messages", count: unreadForClient(client) },
          { href: "/account/details", label: "Details" },
        ]}
      >
        {children}
      </Shell>
      {chat.on && <ChatWidget name={chat.name} greeting={chat.greeting} />}
    </>
  );
}
