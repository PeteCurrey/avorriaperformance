import Link from "next/link";
import { MEGA_MENU } from "@/data/mega-menu";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { getSettings } from "@/lib/control/settings";

/** Saving in /admin refreshes pages straight away. This is the fallback. */
export const revalidate = 600;

export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { banner, chat, business } = await getSettings();
  return (
    <>
      <a
        href="#main"
        data-behind-menu
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-invert focus:px-4 focus:py-2 focus:text-page"
      >
        Skip to content
      </a>
      {banner.on && banner.text && (
        <p data-behind-menu className="bg-accent-fill px-5 py-2.5 text-center text-[15px] text-on-fill">
          {banner.text}
          {banner.href && <> <Link href={banner.href} className="underline underline-offset-4">Find out more</Link></>}
        </p>
      )}
      <SiteHeader menu={MEGA_MENU} />
      <main id="main" data-behind-menu className="flex-1">
        {children}
      </main>
      <SiteFooter business={business} />
      {chat.on && <ChatWidget name={chat.name} greeting={chat.greeting} />}
      <ScrollReveal />
    </>
  );
}
