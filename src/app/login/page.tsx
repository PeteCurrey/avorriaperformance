"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { name, email, phone, password },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }

      const role = data.user?.role;
      if (role === "admin") router.push("/admin");
      else if (role === "technician") router.push("/engineer");
      else if (role === "fleet_manager") router.push("/fleet");
      else router.push("/account");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword("AvorriaDemo2026!");
  }

  return (
    <div className="mx-auto max-w-[540px] px-5 py-16 sm:py-24">
      <div className="border border-[#3A3E40] bg-[#292C2D] p-8 sm:p-10 space-y-6">
        <div className="space-y-2">
          <p className="mono-label text-[#89917A]">AVORRIA Digital Ecosystem</p>
          <h1 className="font-editorial text-3xl text-[#F4F4F0]">
            {mode === "login" ? "Sign In to Your Account" : "Create Rider Account"}
          </h1>
        </div>

        <div className="flex border-b border-[#3A3E40]">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`px-4 py-2.5 mono-label border-b-2 ${
              mode === "login"
                ? "border-[#89917A] text-[#F4F4F0]"
                : "border-transparent text-[#A7AAA5]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`px-4 py-2.5 mono-label border-b-2 ${
              mode === "register"
                ? "border-[#89917A] text-[#F4F4F0]"
                : "border-transparent text-[#A7AAA5]"
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block mono-label text-[#A7AAA5] mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
                />
              </div>
              <div>
                <label className="block mono-label text-[#A7AAA5] mb-1.5">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="login-email" className="block mono-label text-[#A7AAA5] mb-1.5">
              Email Address *
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block mono-label text-[#A7AAA5] mb-1.5">
              Password *
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
            />
          </div>

          {error && (
            <div role="alert" className="border border-[#89917A] bg-[#161819] p-3 text-xs text-[#F4F4F0]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#89917A] py-3.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>

          {mode === "login" && (
            <div className="text-right">
              <a
                href="/forgot-password"
                className="text-xs text-[#A7AAA5] hover:text-[#89917A] underline"
              >
                Forgot password?
              </a>
            </div>
          )}
        </form>

        <div className="border-t border-[#3A3E40] pt-5 space-y-2.5">
          <p className="mono-label text-[#A7AAA5]">Local Staging Role Accounts</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Rider Account", email: "rider@avorria.co.uk" },
              { label: "Fleet Manager", email: "fleet@avorria.co.uk" },
              { label: "Technician", email: "tech@avorria.co.uk" },
              { label: "Admin Control", email: "admin@avorria.co.uk" },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="border border-[#3A3E40] bg-[#202324] px-3 py-2 text-left text-xs text-[#A7AAA5] hover:border-[#89917A] hover:text-[#F4F4F0]"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
