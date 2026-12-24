"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/control/clients";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

/** A conversation between a client and the team, from either side. Marks itself read when opened. */
export function Thread({ messages, mine, unread, read }: { messages: Message[]; mine: Message["from"]; unread: number; read: () => Promise<void> }) {
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (unread) read();
  }, [unread, read]);
  useEffect(() => {
    const list = end.current?.parentElement;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);
  return (
    <ol className="max-h-[55svh] space-y-4 overflow-y-auto pr-1" tabIndex={0} aria-label="Messages">
      {messages.map((m) => (
        <li key={m.at} className={m.from === mine ? "flex flex-col items-end" : ""}>
          <p className={`rounded-card max-w-[85%] whitespace-pre-line break-words px-4 py-3 ${m.from === mine ? "bg-accent-fill text-on-fill" : "border-l-2 border-livery bg-panel"}`}>{m.text}</p>
          <p className="mt-1 text-sm text-muted">{m.from === mine && mine === "client" ? "You" : m.who.split(" ")[0]}, {when(m.at)}</p>
        </li>
      ))}
      <li ref={end} aria-hidden="true" />
    </ol>
  );
}
