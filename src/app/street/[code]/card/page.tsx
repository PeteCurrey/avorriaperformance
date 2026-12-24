import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { PrintButton } from "@/components/dash/PrintButton";
import { streetByCode } from "@/lib/control/street";
import { niceDate } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Street Day card", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** One page to put on a noticeboard or through a door. */
export default async function CardPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const day = await streetByCode(code).catch(() => null);
  if (!day?.open) notFound();
  const qr = await QRCode.toString(`${SITE_URL}/street/${code}`, { type: "svg", margin: 0, color: { dark: "#161819", light: "#ffffff" } });
  return (
    <main className="mx-auto w-full max-w-[720px] px-5 py-8 print:max-w-none print:p-0">
      <div className="mb-6 print:hidden"><PrintButton /></div>
      <article className="rounded-card border border-line bg-white p-8 text-center sm:p-14 print:border-0">
        <AvorriaWordmark className="mx-auto h-7" />
        <h1 className="font-display mt-12 text-4xl sm:text-6xl">The bike workshop is coming to our street</h1>
        <p className="mt-8 text-2xl sm:text-3xl">{niceDate(day.date)}</p>
        <p className="mx-auto mt-6 max-w-md text-xl">Book your bike in for the same day and there's no call-out or travel charge.</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the server for this card */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(qr)}`} alt="Code to scan to book the same day" className="mx-auto mt-10 h-52 w-52" />
        <p className="mt-6 text-lg">Scan to see your price</p>
        <p className="mt-10 text-muted">For postcodes starting {day.sector}. Subject to space.</p>
      </article>
    </main>
  );
}
