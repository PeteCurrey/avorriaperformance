import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SITE_URL } from "@/lib/site";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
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
    images: [{ url: "/images/avorria-workshop-sunrise.jpg", width: 1672, height: 941 }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-GB" className={archivo.variable}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:bg-invert focus:px-4 focus:py-2 focus:text-page"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
