"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", email }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to start recovery.");
      return;
    }
    setMessage(data.message);
    if (data.previewToken) {
      setToken(data.previewToken);
    }
    setStep("reset");
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/auth/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset", email, token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to reset password.");
      return;
    }
    setMessage(data.message);
    setStep("done");
  }

  return (
    <div className="mx-auto max-w-[520px] px-5 py-16 sm:py-24">
      <div className="rounded-card border border-line bg-raised p-8 space-y-6">
        <p className="mono-label text-accent">Account Security</p>
        <h1 className="font-display text-3xl text-ink">Password Recovery</h1>

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label htmlFor="rec-email" className="block mono-label text-muted mb-2">
                Registered Email Address *
              </label>
              <input
                id="rec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
              />
            </div>
            {error && <p className="text-xs text-accent">{error}</p>}
            <button
              type="submit"
              className="w-full bg-accent-fill py-3.5 mono-label text-on-fill font-medium hover:bg-invert"
            >
              Send Recovery Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            {message && <p className="text-xs text-muted">{message}</p>}
            <div>
              <label className="block mono-label text-muted mb-2">Recovery Token *</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
              />
            </div>
            <div>
              <label className="block mono-label text-muted mb-2">New Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
              />
            </div>
            {error && <p className="text-xs text-accent">{error}</p>}
            <button
              type="submit"
              className="w-full bg-accent-fill py-3.5 mono-label text-on-fill font-medium hover:bg-invert"
            >
              Reset Password
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <p className="text-sm text-ink">{message}</p>
            <Link
              href="/login"
              className="inline-block bg-accent-fill px-6 py-3 mono-label text-on-fill font-medium hover:bg-invert"
            >
              Return to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
