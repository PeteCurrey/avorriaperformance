import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/account/LoginForm";
import { ACCOUNTS_CLOSED_MESSAGE, isDemoMode } from "@/lib/runtime-mode";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  if (isDemoMode()) return <LoginForm />;
  return (
    <div className="mx-auto max-w-[560px] px-5 py-20">
      <h1 className="font-display text-4xl">Accounts are coming</h1>
      <p className="mb-7 mt-3 text-lg text-muted">{ACCOUNTS_CLOSED_MESSAGE}</p>
      <Link href="/book" className="btn btn-primary">Book a visit</Link>
    </div>
  );
}
