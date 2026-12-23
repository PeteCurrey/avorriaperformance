import type { Metadata } from "next";
import { Work_Sans } from "next/font/google";
import "./globals.css";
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
        {children}
      </body>
    </html>
  );
}
