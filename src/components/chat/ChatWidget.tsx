"use client";

import { MessageCircle, RotateCcw, Send, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatBookingForm, ChatMessageForm } from "@/components/chat/ChatForms";
import { EMPTY_DRAFT, type ChatCard, type ChatDraft, type ChatReply } from "@/lib/chat/types";

interface Line {
  role: "user" | "assistant";
  text: string;
  card?: ChatCard;
}

interface Saved {
  id: string;
  lines: Line[];
  draft: ChatDraft;
  suggestions: string[];
}

const KEY = "avorria-chat";
const STARTERS = ["Regular service", "Something's wrong", "How much is it?", "Do you cover my area?"];

/** On these pages the button would sit on top of a form or a private page. */
const HIDDEN_ON = /^\/(login|forgot-password|visit)(\/|$)/;

export function ChatWidget({ greeting }: { greeting: string }) {
  const pathname = usePathname();
  const fresh = (): Saved => ({ id: "", lines: [{ role: "assistant", text: greeting }], draft: EMPTY_DRAFT, suggestions: STARTERS });
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<Saved>(fresh);
  const [typing, setTyping] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
      if (saved?.lines?.length) setChat(saved);
    } catch {
      // Start fresh.
    }
  }, []);

  useEffect(() => {
    // Any link to #chat opens it, so pages can point here without knowing how it works.
    const check = () => {
      if (location.hash !== "#chat") return;
      setOpen(true);
      history.replaceState(null, "", location.pathname + location.search);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [pathname]);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    const last = log?.querySelector<HTMLElement>("[data-line]:last-of-type");
    // A form is taller than the panel, so start at the top of it. Otherwise follow the newest message.
    if (log) log.scrollTop = chat.lines.at(-1)?.card && last ? last.offsetTop - log.offsetTop - 16 : log.scrollHeight;
  }, [chat.lines, typing, open]);

  function save(next: Saved) {
    setChat(next);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // It still works, it just won't survive a reload.
    }
  }

  async function ask(message: string) {
    const said = message.trim();
    if (!said || typing !== null) return;
    const id = chat.id || crypto.randomUUID();
    const lines: Line[] = [...chat.lines, { role: "user", text: said }];
    save({ ...chat, id, lines, suggestions: [] });
    setText("");
    setError(null);
    setTyping("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: id, draft: chat.draft, messages: lines.slice(-30).map(({ role, text: t }) => ({ role, text: t })) }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let reply: ChatReply | undefined;
      let partial = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const events = buffer.split("\n");
        buffer = events.pop() ?? "";
        for (const line of events) {
          const event = JSON.parse(line);
          if (event.type === "text") {
            partial += event.text;
            setTyping(partial);
          } else reply = event.reply;
        }
      }
      if (!reply) throw new Error();
      save({ id, lines: [...lines, { role: "assistant", text: reply.text, card: reply.card }], draft: reply.draft, suggestions: reply.suggestions });
    } catch (e) {
      setError((e instanceof Error && e.message) || "That didn't send. Check your connection and try again.");
      save({ ...chat, id });
      setText(said);
    } finally {
      setTyping(null);
    }
  }

  function close() {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  if (HIDDEN_ON.test(pathname)) return null;
  const lastCard = chat.lines.findLastIndex((l) => l.card);

  return (
    <div data-behind-menu className="theme-dark">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="chat-panel"
        className={`btn btn-primary fixed bottom-4 right-4 z-40 min-h-12 px-3.5 shadow-lg shadow-black/20 sm:bottom-6 sm:right-6 sm:px-5 ${open ? "max-sm:hidden" : ""}`}
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
        <span className="max-sm:sr-only">{open ? "Close" : "Ask or book"}</span>
      </button>

      {open && (
        <section
          id="chat-panel"
          aria-label="Chat with the booking assistant"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="chat-panel rounded-card fixed inset-x-0 bottom-0 z-[60] flex h-[88svh] flex-col overflow-hidden border border-line bg-panel shadow-2xl shadow-black/40 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100svh-8rem))] sm:w-[410px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-xl">Booking assistant</h2>
              <p className="text-sm text-muted">Automated. Ask for a person any time.</p>
            </div>
            <div className="flex">
              <button type="button" onClick={() => save(fresh())} aria-label="Start again" className="grid h-11 w-11 place-items-center text-muted hover:text-ink">
                <RotateCcw className="h-5 w-5" />
              </button>
              <button type="button" onClick={close} aria-label="Close chat" className="grid h-11 w-11 place-items-center text-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div ref={logRef} role="log" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
            {chat.lines.map((line, i) => (
              <div key={i} data-line className={line.role === "user" ? "flex justify-end" : ""}>
                <p
                  className={`rounded-card whitespace-pre-line px-4 py-3 ${line.role === "user" ? "max-w-[85%] bg-accent-fill text-on-fill" : "max-w-[92%] border-l-2 border-livery bg-raised"}`}
                >
                  <span className="sr-only">{line.role === "user" ? "You: " : "Assistant: "}</span>
                  {line.text}
                </p>
                {line.card && i === lastCard && (
                  <div className="mt-3">
                    {line.card.kind === "booking" ? <ChatBookingForm key={i} draft={line.card.draft} /> : <ChatMessageForm key={i} />}
                  </div>
                )}
              </div>
            ))}
            {typing !== null && (
              <p className="rounded-card max-w-[92%] whitespace-pre-line border-l-2 border-livery bg-raised px-4 py-3">
                {typing || <span className="chat-dots" aria-label="Thinking"><i /><i /><i /></span>}
              </p>
            )}
            {error && <p role="alert" className="border-l-4 border-red-500 pl-3">{error}</p>}
          </div>

          {chat.suggestions.length > 0 && typing === null && (
            <ul className="flex flex-wrap gap-2 px-5 pb-3">
              {chat.suggestions.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => ask(s)} className="min-h-10 border border-line px-3 text-[15px] transition-colors hover:border-accent hover:text-accent">
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(text);
            }}
            className="border-t border-line p-4"
          >
            <div className="flex gap-2">
              <label htmlFor="chat-text" className="sr-only">Your message</label>
              <input id="chat-text" ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} autoComplete="off" placeholder="Type a message" className="field" />
              <button type="submit" disabled={!text.trim() || typing !== null} aria-label="Send" className="btn btn-primary w-12 shrink-0 px-0 disabled:opacity-50">
                <Send className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-[13px] text-muted">
              No contact details here, please. The booking form asks for them. <Link href="/privacy#chat" className="underline">Privacy</Link>
            </p>
          </form>
        </section>
      )}
    </div>
  );
}
