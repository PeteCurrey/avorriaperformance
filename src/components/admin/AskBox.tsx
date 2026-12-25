"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { NEXT_KEY } from "@/components/admin/AskMorgan";
import { MorganAvatar } from "@/components/admin/MorganAvatar";

export function AskBox() {
  const router = useRouter();
  function go(said: string) {
    if (!said.trim()) return;
    sessionStorage.setItem(NEXT_KEY, said.trim());
    router.push("/admin/ask");
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); go(String(new FormData(e.currentTarget).get("ask") ?? "")); }} className="rounded-card mb-6 flex items-center gap-3 border border-line bg-raised p-4">
      <MorganAvatar className="h-12 w-12 max-sm:hidden" />
      <label htmlFor="ask-box" className="sr-only">Ask Morgan, your AI office manager</label>
      <input id="ask-box" name="ask" maxLength={1000} autoComplete="off" placeholder="Ask Morgan anything about the business" className="field" />
      <button type="submit" aria-label="Ask" className="btn btn-primary h-12 w-12 shrink-0 px-0"><Send className="h-5 w-5" /></button>
    </form>
  );
}
