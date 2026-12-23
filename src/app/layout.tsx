import type { Metadata } from "next";
import { Work_Sans } from "next/font/google";
import "./globals.css";
import { MEGA_MENU } from "@/data/mega-menu";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SITE_URL } from "@/lib/site";

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["200", "300"],
  variable: "--font-work-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Avorria Performance | Mobile bike workshop, at your door",
    template: "%s | Avorria Performance",
  },
  description:
    "A fully equipped bike workshop that comes to your home or work across South Yorkshire and the East Midlands. Fixed labour prices and a service record for every bike.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "Avorria Performance",
    images: [{ url: "/images/share.jpg", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" className={workSans.variable}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          data-behind-menu
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-invert focus:px-4 focus:py-2 focus:text-page"
        >
          Skip to content
        </a>
        <SiteHeader menu={MEGA_MENU} />
        <main id="main" data-behind-menu className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
