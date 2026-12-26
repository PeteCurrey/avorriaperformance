"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { checkReaderAction, startReaderAction, stopReaderAction, type ReaderReply } from "@/app/admin/(desk)/reader-actions";

const EVERY_MS = 2500;

/** Sends the price to a card reader and says how it's going. */
export function TakeCard({ reference, price, readers, waiting }: { reference: string; price: string; readers: Array<{ id: string; label: string }>; waiting?: string }) {
  const router = useRouter();
  const [reader, setReader] = useState(waiting ?? readers[0].id);
  const [now, setNow] = useState<ReaderReply | { state: "ready" }>(waiting ? { state: "waiting" } : { state: "ready" });
  const [busy, setBusy] = useState(false);
  const label = readers.find((r) => r.id === reader)?.label ?? "the reader";

  const took = useCallback((next: ReaderReply) => {
    setNow(next);
    if (next.state === "paid") router.refresh();
  }, [router]);

  useEffect(() => {
    if (now.state !== "waiting" || busy) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const look = async () => {
      // A lost signal on the phone is no reason to stop looking.
      const next = await checkReaderAction(reference).catch(() => null);
      if (!live) return;
      if (next && next.state !== "waiting") took(next);
      else timer = setTimeout(look, EVERY_MS);
    };
    timer = setTimeout(look, EVERY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [now.state, busy, reference, took]);

  async function ask(work: () => Promise<ReaderReply>) {
    setBusy(true);
    try {
      took(await work());
    } catch {
      // It may still have reached the reader, so go and look.
      setNow({ state: "waiting" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 grid gap-3 border-t border-line pt-4">
      <div aria-live="polite" className="empty:hidden">
        {now.state === "waiting" && <p className="border-l-4 border-livery pl-3">{price} is on {label}. Ask them to tap or insert their card.</p>}
        {now.state === "paid" && <p className="border-l-4 border-livery pl-3">Paid. We've emailed them.</p>}
        {now.state === "stopped" && <p className="border-l-4 border-line pl-3">Stopped. Nothing was charged.</p>}
        {now.state === "failed" && <p className="border-l-4 border-red-600 pl-3">{now.why} Nothing was charged.</p>}
        {now.state === "error" && <p className="border-l-4 border-red-600 pl-3">{now.why}</p>}
      </div>
      {now.state === "waiting" ? (
        <div><button type="button" disabled={busy} onClick={() => ask(() => stopReaderAction(reference))} className="btn btn-outline disabled:opacity-60">{busy ? "One moment…" : "Stop"}</button></div>
      ) : now.state !== "paid" && (
        <>
          {readers.length > 1 && (
            <label className="grid gap-1">
              <span>Card reader</span>
              <select value={reader} onChange={(e) => setReader(e.target.value)} className="field">{readers.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
            </label>
          )}
          <div><button type="button" disabled={busy} onClick={() => ask(() => startReaderAction(reference, reader))} className="btn btn-primary disabled:opacity-60">{busy ? "Sending…" : `Take ${price} by card`}</button></div>
        </>
      )}
    </div>
  );
}
