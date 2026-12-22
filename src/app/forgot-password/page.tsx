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
      <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-6">
        <p className="mono-label text-[#89917A]">Account Security</p>
        <h1 className="font-editorial text-3xl text-[#F4F4F0]">Password Recovery</h1>

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label htmlFor="rec-email" className="block mono-label text-[#A7AAA5] mb-2">
                Registered Email Address *
              </label>
              <input
                id="rec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
            {error && <p className="text-xs text-[#89917A]">{error}</p>}
            <button
              type="submit"
              className="w-full bg-[#89917A] py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Send Recovery Token
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            {message && <p className="text-xs text-[#A7AAA5]">{message}</p>}
            <div>
              <label className="block mono-label text-[#A7AAA5] mb-2">Recovery Token *</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
            <div>
              <label className="block mono-label text-[#A7AAA5] mb-2">New Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
              />
            </div>
            {error && <p className="text-xs text-[#89917A]">{error}</p>}
            <button
              type="submit"
              className="w-full bg-[#89917A] py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Reset Password
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4">
            <p className="text-sm text-[#F4F4F0]">{message}</p>
            <Link
              href="/login"
              className="inline-block bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Return to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
