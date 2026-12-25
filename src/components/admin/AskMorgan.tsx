"use client";

import { RotateCcw, Send } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { applyProposalAction } from "@/app/admin/(desk)/office-actions";
import { MorganAvatar } from "@/components/admin/MorganAvatar";
import type { Result } from "@/lib/control/form";
import type { OfficeReply, Proposal } from "@/lib/office/types";

interface Line {
  role: "user" | "assistant";
  text: string;
  cards?: Array<Proposal & { saved?: Result }>;
  source?: OfficeReply["source"];
}

const HELLO = "Hi, I'm Morgan. I can see your visits, money, customers, sales and stock. Ask me how things are going, or tell me what you need doing.";
const STARTERS = ["What needs doing first?", "Who owes us money?", "How did we do last month?", "What do I need to reorder?", "Any enquiries to answer?", "Which customers have gone quiet?"];

/** Links to other admin pages only. Anything else stays as plain words. */
function linked(text: string): ReactNode {
  return text.split(/(\[[^\]]+\]\(\/admin[^\s)]*\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\((\/admin[^\s)]*)\)$/);
    return m ? <Link key={i} href={m[2]} className="underline underline-offset-4">{m[1]}</Link> : <Fragment key={i}>{part.replace(/<\/?enquiry>/g, "")}</Fragment>;
  });
}

function Words({ text }: { text: string }) {
  const blocks: Array<string | string[]> = [];
  for (const line of text.split("\n")) {
    const item = line.match(/^\s*[-•]\s+(.*)/)?.[1];
    const last = blocks.at(-1);
    if (item === undefined) blocks.push(line);
    else if (Array.isArray(last)) last.push(item);
    else blocks.push([item]);
  }
  return (
    <div className="space-y-2 [overflow-wrap:anywhere]">
      {blocks.map((b, i) => (Array.isArray(b) ? <ul key={i} className="list-disc space-y-1 pl-5">{b.map((t, n) => <li key={n}>{linked(t)}</li>)}</ul> : b.trim() && <p key={i}>{linked(b)}</p>))}
    </div>
  );
}

function Card({ card, onSaved }: { card: Proposal & { saved?: Result }; onSaved: (r: Result) => void }) {
  const [words, setWords] = useState(card.editable ?? "");
  const [error, setError] = useState<string>();
  const [saving, start] = useTransition();
  const id = `words-${card.title.replace(/\W+/g, "-")}`;
  return (
    <section aria-label={card.title} className="rounded-card mt-3 border border-line border-l-4 border-l-livery bg-page p-4 sm:p-5">
      <h3 className="font-display text-lg">{card.title}</h3>
      {card.rows.length > 0 && <dl className="mt-3">{card.rows.map(([k, v], i) => <div key={i} className="grid gap-x-4 border-t border-line py-2 sm:grid-cols-[11rem_1fr]"><dt className="text-muted">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
      {card.editable !== undefined && (card.saved ? <p className="mt-3 whitespace-pre-line">{words}</p> : <><label htmlFor={id} className="sr-only">The words</label><textarea id={id} value={words} onChange={(e) => setWords(e.target.value)} rows={9} maxLength={4000} className="field mt-3" /></>)}
      {card.saved ? (
        <p role="status" className="mt-4 border-l-4 border-livery pl-3">{card.saved.ok}{card.saved.link && <> <Link href={card.saved.link} className="underline underline-offset-4">Open it</Link></>}</p>
      ) : (
        <button
          type="button"
          disabled={saving || (card.editable !== undefined && !words.trim())}
          onClick={() => start(async () => {
            setError(undefined);
            try {
              const r = await applyProposalAction(card.kind, card.editable === undefined ? card.data : { ...card.data, text: words });
              if (r.error) setError(r.error);
              else onSaved(r);
            } catch {
              setError("That didn't save. Check your connection and try again.");
            }
          })}
          className="btn btn-primary mt-4 disabled:opacity-60"
        >
          {saving ? "Saving…" : card.button}
        </button>
      )}
      {error && <p role="alert" className="mt-3 border-l-4 border-red-600 pl-3">{error}</p>}
    </section>
  );
}

/** Where the box on the Today page leaves a question. Kept out of the address, because it may name a customer. */
export const NEXT_KEY = "avorria-morgan-next";

export function AskMorgan({ who }: { who: string }) {
  // Kept for this tab only, and separately for each person who signs in.
  const key = `avorria-morgan-${who}`;
  const [lines, setLines] = useState<Line[]>([]);
  const [typing, setTyping] = useState<string | null>(null);
  const [step, setStep] = useState("");
  const [error, setError] = useState<string>();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  function save(next: Line[]) {
    setLines(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next.slice(-40)));
    } catch {
      // It still works, it just won't survive a reload.
    }
  }

  async function ask(message: string, before = lines) {
    const said = message.trim();
    if (!said || typing !== null) return;
    const next: Line[] = [...before, { role: "user", text: said }];
    save(next);
    setText("");
    setError(undefined);
    setTyping("");
    setStep("");
    // Tells Morgan which cards were acted on, so nothing gets suggested twice.
    const messages = next.slice(-24).map((l, i, all) => {
      const cards = l.role === "user" ? (all[i - 1]?.cards ?? []) : [];
      return { role: l.role, text: `${cards.map((c) => `(Card "${c.title}": ${c.saved ? "saved" : "not saved"}.)\n`).join("")}${l.text}`.slice(0, 8000) };
    });
    try {
      const res = await fetch("/api/admin/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }) });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error);
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let partial = "";
      let reply: OfficeReply | undefined;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const events = buffer.split("\n");
        buffer = events.pop() ?? "";
        for (const line of events) {
          const event = JSON.parse(line);
          if (event.type === "text") setTyping((partial += event.text));
          else if (event.type === "step") {
            partial = "";
            setTyping("");
            setStep(event.step);
          } else if (event.type === "error") throw new Error(event.error);
          else reply = event.reply;
        }
      }
      if (!reply) throw new Error();
      save([...next, { role: "assistant", ...reply }]);
    } catch (e) {
      setError((e instanceof Error && e.message) || "That didn't send. Check your connection and try again.");
      save(before);
      setText(said);
    } finally {
      setTyping(null);
    }
  }

  useEffect(() => {
    let saved: Line[] = [];
    try {
      saved = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    } catch {
      // Start fresh.
    }
    setLines(saved);
    const first = asked.current ? null : sessionStorage.getItem(NEXT_KEY);
    asked.current = true;
    sessionStorage.removeItem(NEXT_KEY);
    if (first) ask(first, saved);
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lines.length || typing !== null) end.current?.scrollIntoView({ block: "nearest" });
  }, [lines, typing]);

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex items-center gap-4">
        <MorganAvatar className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl">Morgan</h1>
          <p className="text-muted">Your AI office manager. Nothing's saved or sent until you press the button.</p>
        </div>
        {lines.length > 0 && <button type="button" onClick={() => save([])} aria-label="Start again" className="grid h-11 w-11 shrink-0 place-items-center text-muted hover:text-ink"><RotateCcw className="h-5 w-5" /></button>}
      </div>

      <div role="log" aria-live="polite" className="space-y-5">
        <div className="rounded-card w-fit max-w-full bg-raised px-5 py-4">{HELLO}</div>
        {lines.map((l, i) => l.role === "user" ? (
          <p key={i} className="rounded-card ml-auto w-fit max-w-[85%] whitespace-pre-line bg-accent-fill px-5 py-3 text-on-fill [overflow-wrap:anywhere]"><span className="sr-only">You: </span>{l.text}</p>
        ) : (
          <div key={i}>
            <div className="rounded-card w-fit max-w-full bg-raised px-5 py-4"><span className="sr-only">Morgan: </span><Words text={l.text} /></div>
            {l.cards?.map((c, n) => <Card key={n} card={c} onSaved={(saved) => save(lines.map((x, at) => (at === i ? { ...x, cards: x.cards?.map((y, m) => (m === n ? { ...y, saved } : y)) } : x)))} />)}
          </div>
        ))}
        {typing !== null && <div className="rounded-card w-fit max-w-full bg-raised px-5 py-4">{typing ? <Words text={typing} /> : step ? <p className="text-muted">{step}…</p> : <span className="chat-dots" aria-label="Morgan is thinking"><i /><i /><i /></span>}</div>}
        {error && <p role="alert" className="border-l-4 border-red-600 pl-3">{error}</p>}
      </div>

      {lines.length === 0 && typing === null && <ul className="mt-6 flex flex-wrap gap-2">{STARTERS.map((s) => <li key={s}><button type="button" onClick={() => ask(s)} className="rounded-card min-h-11 border border-line bg-raised px-4 transition-colors hover:border-accent">{s}</button></li>)}</ul>}

      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="sticky bottom-0 mt-6 flex items-end gap-2 bg-page py-4">
        <label htmlFor="ask" className="sr-only">Ask Morgan</label>
        <textarea id="ask" rows={2} value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }} placeholder="Ask, or tell me what you need" className="field" />
        <button type="submit" disabled={!text.trim() || typing !== null} aria-label="Send" className="btn btn-primary h-12 w-12 shrink-0 px-0 disabled:opacity-50"><Send className="h-5 w-5" /></button>
      </form>
      <div ref={end} />
    </div>
  );
}
