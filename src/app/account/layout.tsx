import type { Metadata } from "next";
import { clientSignOutAction } from "@/app/account/actions";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Shell } from "@/components/dash/Shell";
import { fleetArea } from "@/lib/control/fleet";
import { unreadForClient } from "@/lib/control/clients";
import { getSettings } from "@/lib/control/settings";

export const metadata: Metadata = { title: { default: "Your account", template: "%s | Your Avorria account" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [{ client, toAnswer, fleet, allFaults }, { chat }] = await Promise.all([fleetArea(), getSettings()]);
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
          // Someone with a bike or two doesn't need it. The Bikes page still links there.
          ...(client.company || client.bikes.length >= 3 || fleet.some((b) => b.code) ? [{ href: "/account/fleet", label: "Fleet", count: allFaults.filter((f) => f.data.status === "open").length }] : []),
          { href: "/account/payments", label: "Payments" },
          { href: "/account/messages", label: "Messages", count: unreadForClient(client) },
          { href: "/account/details", label: "Details" },
        ]}
      >
        {children}
      </Shell>
      {chat.on && <div className="print:hidden"><ChatWidget name={chat.name} greeting={chat.greeting} /></div>}
    </>
  );
}
