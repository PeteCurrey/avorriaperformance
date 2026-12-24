"use client";

import { RotateCcw, Send, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/chat/Avatar";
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
const HELLO_KEY = "avorria-chat-hello";
/** A reply that lands instantly feels like a form. This is about as long as a quick typist takes. */
const SHORTEST_REPLY_MS = 900;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const bubbles = (text: string) => text.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);

const STARTERS = ["Regular service", "Something's wrong", "How much is it?", "Do you cover my area?"];

/** On these pages the button would sit on top of a form or a private page. */
const HIDDEN_ON = /^\/visit(\/|$)/;

/** One turn from the assistant, sent as a few short messages the way a person would. */
function Says({ name, text }: { name: string; text: string }) {
  return (
    <div className="flex items-end gap-2.5">
      <Avatar className="h-8 w-8" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <span className="sr-only">{name}: </span>
        {bubbles(text).map((t, i) => (
          <p key={i} style={{ animationDelay: `${i * 260}ms` }} className="chat-bubble rounded-card w-fit max-w-full whitespace-pre-line break-words bg-raised px-4 py-3">{t}</p>
        ))}
      </div>
    </div>
  );
}

export function ChatWidget({ name, greeting }: { name: string; greeting: string }) {
  const pathname = usePathname();
  const fresh = (): Saved => ({ id: "", lines: [{ role: "assistant", text: greeting }], draft: EMPTY_DRAFT, suggestions: STARTERS });
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<Saved>(fresh);
  const [typing, setTyping] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hello, setHello] = useState(false);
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
    // Says hello once, to someone who has read past the first screen, so it never covers the postcode check.
    if (open || HIDDEN_ON.test(pathname) || pathname.startsWith("/account") || pathname === "/book") return;
    if (sessionStorage.getItem(HELLO_KEY) || sessionStorage.getItem(KEY)) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (timer || window.scrollY < window.innerHeight) return;
      timer = setTimeout(() => {
        sessionStorage.setItem(HELLO_KEY, "1");
        setHello(true);
      }, 4000);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open, pathname]);

  useEffect(() => {
    if (open) setHello(false);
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
    const started = Date.now();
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
      if (!partial) await wait(Math.max(0, SHORTEST_REPLY_MS - (Date.now() - started)));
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
      {hello && !open && (
        <div className="chat-hello rounded-card fixed bottom-24 right-6 z-40 hidden max-w-[17rem] items-start border border-line bg-panel shadow-lg shadow-black/20 sm:flex">
          <button type="button" onClick={() => setOpen(true)} className="px-4 py-3 text-left hover:text-accent">Hi, I'm {name}. Shout if I can help with your bike.</button>
          <button type="button" onClick={() => setHello(false)} aria-label={`Dismiss ${name}'s message`} className="grid h-11 w-11 shrink-0 place-items-center text-muted hover:text-ink"><X className="h-4 w-4" /></button>
        </div>
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="chat-panel"
        className={`btn btn-primary fixed bottom-4 right-4 z-40 min-h-14 rounded-full p-1.5 shadow-lg shadow-black/20 sm:bottom-6 sm:right-6 sm:pr-5 ${open ? "max-sm:hidden" : ""}`}
      >
        {open ? <span className="grid h-11 w-11 place-items-center"><X className="h-5 w-5" aria-hidden="true" /></span> : <Avatar className="h-11 w-11" />}
        <span className="max-sm:sr-only">{open ? "Close" : `Ask ${name}`}</span>
      </button>

      {open && (
        <section
          id="chat-panel"
          aria-label={`Chat with ${name}, our AI assistant`}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="chat-panel rounded-card fixed inset-x-0 bottom-0 z-[60] flex h-[88svh] flex-col overflow-hidden border border-line bg-panel shadow-2xl shadow-black/40 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[min(680px,calc(100svh-8rem))] sm:w-[410px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12" />
              <div>
                <h2 className="font-display text-xl">{name}</h2>
                <p className="text-sm text-muted">AI assistant. Ask for a person any time.</p>
              </div>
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
                {line.role === "user" ? (
                  <p className="rounded-card max-w-[85%] whitespace-pre-line break-words bg-accent-fill px-4 py-3 text-on-fill"><span className="sr-only">You: </span>{line.text}</p>
                ) : (
                  <Says name={name} text={line.text} />
                )}
                {line.card && i === lastCard && (
                  <div className="mt-3">
                    {line.card.kind === "booking" ? <ChatBookingForm key={i} draft={line.card.draft} /> : <ChatMessageForm key={i} />}
                  </div>
                )}
              </div>
            ))}
            {typing !== null && (
              typing ? <Says name={name} text={typing} /> : (
                <div className="flex items-end gap-2.5">
                  <Avatar className="h-8 w-8" />
                  <p className="rounded-card bg-raised px-4 py-3"><span className="chat-dots" aria-label={`${name} is typing`}><i /><i /><i /></span></p>
                </div>
              )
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
              <input id="chat-text" ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} autoComplete="off" placeholder={`Message ${name}`} className="field" />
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
