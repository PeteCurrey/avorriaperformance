"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Event links carry what they're about, so the message starts itself.
    const about = new URLSearchParams(location.search).get("about");
    if (about && messageRef.current && !messageRef.current.value) messageRef.current.value = `I'd like a place at: ${about.slice(0, 160)}\n`;
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) setReference(data.reference);
      else setError(data.error);
    } catch {
      setError("We couldn't send that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (reference) {
    return (
      <div role="status" className="rounded-card border-l-4 border-livery bg-raised p-6">
        <p className="font-display text-xl">Thanks, we've got your message</p>
        <p className="mt-1 text-muted">We'll reply by email. Your reference is {reference}.</p>
      </div>
    );
  }

  return (
    <form id="message" onSubmit={submit} className="scroll-mt-24 rounded-card space-y-5 bg-raised p-6 sm:p-8">
      <div>
        <label htmlFor="contact-name" className="mono-label block">Name</label>
        <input id="contact-name" name="name" required autoComplete="name" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="contact-email" className="mono-label block">Email</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="contact-message" className="mono-label block">Message</label>
        <textarea ref={messageRef} id="contact-message" name="message" required minLength={10} rows={5} className="field mt-2" />
      </div>
      <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-70">
        {busy ? "Sending…" : "Send message"}
      </button>
      {error && <p role="alert" className="border-l-4 border-red-600 pl-3">{error}</p>}
      <p className="text-sm text-muted">
        We'll only use this to reply. <Link href="/privacy" className="underline">Privacy</Link>
      </p>
    </form>
  );
}
