import type { Metadata } from "next";
import { Work_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
  variable: "--font-work-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://avorria.co.uk"),
  title: {
    default: "AVORRIA — Performance Engineering | Precision in Every Ride",
    template: "%s | AVORRIA Performance Engineering",
  },
  description:
    "Premium mobile bicycle servicing, suspension servicing and performance engineering delivered to your door across South Yorkshire and the East Midlands.",
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: "AVORRIA Performance Engineering",
    title: "AVORRIA — Performance Engineering",
    description:
      "Precision in every ride. Mobile bicycle servicing, suspension care and performance engineering delivered to your door.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-GB" className={`${workSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#202324] text-[#F4F4F0] antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
