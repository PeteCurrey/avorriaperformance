"use client";

import { useState } from "react";

/** Lets a customer invite neighbours. The link shows the day and the area, never their name or address. */
export function ShareDay({ url, day, hasCallOut }: { url: string; day: string; hasCallOut: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = `A mobile bike workshop is on our street on ${day}. Book the same day and there's no call-out charge: ${url}`;
  return (
    <section className="rounded-card border border-line bg-raised p-6 sm:p-8">
      <h2 className="font-display text-2xl">Know someone nearby with a bike?</h2>
      <p className="mt-2 max-w-2xl text-lg text-muted">
        If they book the same day, they pay no call-out or travel. {hasCallOut ? "Once we've confirmed one of them, your call-out comes off too." : ""}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="btn btn-primary">Share on WhatsApp</a>
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true), () => window.prompt("Copy this link", url))}
        >
          {copied ? "Link copied" : "Copy the link"}
        </button>
        <a href={`${new URL(url).pathname}/card`} target="_blank" rel="noreferrer" className="btn btn-outline">Print a card</a>
      </div>
      <p className="mt-4 text-sm text-muted">The link shows the day and your part of the postcode. It never shows your name, your address or your visit.</p>
    </section>
  );
}
