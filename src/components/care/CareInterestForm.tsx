"use client";

import { useState } from "react";
import Link from "next/link";

export function CareInterestForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/care-interest", {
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
        <p className="font-display text-xl">You're on the list</p>
        <p className="mt-1 text-muted">
          We'll email you before Care opens in your area. Your reference is {reference}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <div>
        <label htmlFor="care-name" className="mono-label block">Name</label>
        <input id="care-name" name="name" required autoComplete="name" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="care-email" className="mono-label block">Email</label>
        <input id="care-email" name="email" type="email" required autoComplete="email" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="care-postcode" className="mono-label block">Postcode</label>
        <input id="care-postcode" name="postcode" required autoComplete="postal-code" className="field mt-2" />
      </div>
      <div>
        <label htmlFor="care-bikes" className="mono-label block">Bikes at home</label>
        <input id="care-bikes" name="bikes" type="number" min={1} max={20} defaultValue={1} required className="field mt-2" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="care-plan" className="mono-label block">Plan</label>
        <select id="care-plan" name="plan" defaultValue="unsure" className="field mt-2">
          <option value="unsure">Not sure yet</option>
          <option value="avorria-plus">Care</option>
          <option value="avorria-performance">Care Performance</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={busy} className="btn btn-primary disabled:opacity-70">
          {busy ? "Sending…" : "Join the list"}
        </button>
        {error && <p role="alert" className="mt-3 border-l-4 border-red-600 pl-3">{error}</p>}
        <p className="mt-3 text-sm text-muted">
          No payment and no commitment. We'll show you the full terms before you're asked to pay. We'll only use this to contact you about Care.{" "}
          <Link href="/privacy" className="underline">Privacy</Link>
        </p>
      </div>
    </form>
  );
}
