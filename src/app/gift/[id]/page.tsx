import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { PrintButton } from "@/components/dash/PrintButton";
import { photo } from "@/data/photos";
import { formatGBP } from "@/data/services";
import { getGift, isUsable } from "@/lib/control/gifts";
import { niceDate } from "@/lib/dates";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Gift card", robots: { index: false, follow: false }, referrer: "same-origin" };
export const dynamic = "force-dynamic";

const FULL = { day: "numeric", month: "long", year: "numeric" } as const;

/** The card itself, to print or send as a link. Shows nothing about who bought it beyond what they wrote. */
export default async function GiftPage({ params }: { params: Promise<{ id: string }> }) {
  const gift = await getGift((await params).id).catch(() => null);
  if (!gift) notFound();
  if (gift.status === "pending") {
    return (
      <main className="mx-auto w-full max-w-[720px] px-5 py-16">
        <h1 className="font-display text-4xl">Nearly there</h1>
        <p className="mt-4 text-lg text-muted">We're waiting for the card payment to come through. It usually takes a few seconds, so refresh this page. If you didn't finish paying, nothing's been taken.</p>
        <Link href="/gift-cards" className="btn btn-outline mt-8">Back to gift cards</Link>
      </main>
    );
  }
  const van = photo("vanDriveway");
  return (
    <main className="mx-auto w-full max-w-[720px] px-5 py-8 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap gap-3 print:hidden"><PrintButton /><Link href="/book" className="btn btn-primary">Book a visit</Link></div>
      <article className="rounded-card overflow-hidden border border-line bg-white print:border-0">
        <div className="relative aspect-[16/9]"><Image src={van.src} alt={van.alt} fill priority sizes="720px" className="object-cover" /></div>
        <div className="p-7 sm:p-12">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <AvorriaWordmark className="h-6" />
            <p className="font-display text-5xl">{formatGBP(gift.pence)}</p>
          </div>
          <h1 className="font-display mt-10 text-3xl sm:text-5xl">{gift.to ? `${gift.to}, the bike workshop's coming to you` : "The bike workshop's coming to you"}</h1>
          {gift.message && <p className="mt-6 whitespace-pre-line text-xl [overflow-wrap:anywhere]">{gift.message}</p>}
          {gift.from && <p className="mt-4 text-xl text-muted">From {gift.from}</p>}
          <dl className="mt-10 grid gap-5 border-t border-ink pt-6 sm:grid-cols-2">
            <div><dt className="text-muted">Your code</dt><dd className="font-display mt-1 text-2xl">{gift.code}</dd></div>
            <div><dt className="text-muted">Use it by</dt><dd className="font-display mt-1 text-2xl">{niceDate(gift.until ?? "", FULL)}</dd></div>
          </dl>
          <p className="mt-8">Book at {SITE_URL.replace("https://", "")}/book. When the work's done, enter the code on your visit page to pay.</p>
          {!isUsable(gift) && <p className="mt-6 border-l-4 border-livery pl-3">{gift.status !== "active" ? "This card has been stopped and can't be used." : gift.balance <= 0 ? "This card has been used up." : "This card has run out."}</p>}
          {isUsable(gift) && gift.balance < gift.pence && <p className="mt-6 border-l-4 border-livery pl-3">{formatGBP(gift.balance)} left to use.</p>}
        </div>
      </article>
    </main>
  );
}
