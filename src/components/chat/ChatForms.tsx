"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { CANCEL_SHORT } from "@/data/terms";
import { chargeableExtras } from "@/lib/booking-calculator";
import { isFreeDay, quoteDraft } from "@/lib/chat/quote";
import { BIKE_LABEL, type ChatDraft } from "@/lib/chat/types";
import { HandoverFields } from "@/components/booking/HandoverFields";
import { TimePicker, useSlots } from "@/components/booking/TimePicker";
import { niceDate, windowOf, WINDOW_LABEL } from "@/lib/dates";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "That didn't send. Please try again.");
  return data;
}

function useSend<T>() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<T | null>(null);
  async function send(work: () => Promise<T>) {
    setBusy(true);
    setError(null);
    try {
      setDone(await work());
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "That didn't send. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, done, send };
}

function Field({ name, label, ...input }: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`chat-${name}`} className="mono-label">{label}</label>
      <input id={`chat-${name}`} name={name} required className="field mt-1" {...input} />
    </div>
  );
}

const TICKS = [
  { name: "acceptedTerms", label: <>I agree to the <Link href="/terms" target="_blank" className="underline">booking terms</Link></> },
  { name: "requestedEarlyStart", label: "Start work even if it's within my 14 days to cancel. I'll pay for what's done if I cancel after that." },
  { name: "acceptedAdditionalWorkPolicy", label: "I understand parts are extra and need my yes" },
];

interface Me { name: string; email: string; phone: string; address: string; postcode: string; place: string }

/** What a signed-in client has saved. It goes into the form only, never into the chat. */
function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    fetch("/api/account/me").then((r) => (r.ok ? r.json() : null)).then(setMe, () => {});
  }, []);
  return me;
}

/** Contact details go from here straight to the booking system. They never pass through the chat. */
export function ChatBookingForm({ draft }: { draft: ChatDraft }) {
  const { busy, error, done, send } = useSend<{ reference: string; message: string; visitPath?: string }>();
  const quote = quoteDraft(draft);
  const me = useMe();
  const [check, setCheck] = useState(0);
  const { slots, loading } = useSlots(draft.date!, quote.estimatedDurationMinutes, check);
  const [picked, setPicked] = useState("");
  // Starts on a free time in the part of the day they asked for.
  const time = slots?.on ? (slots.times.find((t) => t === picked) ?? slots.times.find((t) => windowOf(t) === draft.window) ?? "") : "";
  const sameHome = me && me.postcode.replace(/\s/g, "") === draft.postcode?.replace(/\s/g, "");

  if (done) {
    return (
      <div role="status" className="rounded-card border-l-4 border-livery bg-raised p-4">
        <p className="font-display text-xl">Request sent: {done.reference}</p>
        <p className="mt-2 text-muted">{done.message}</p>
        {done.visitPath && <Link href={done.visitPath} className="btn btn-primary mt-4">See your visit</Link>}
      </div>
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    send(() =>
      post("/api/bookings", {
        source: "chat",
        postcode: draft.postcode,
        serviceLocation: f.serviceLocation,
        addressLine: f.addressLine,
        bikes: draft.bikes.map((b, i) => ({ bicycleType: b.type, serviceSlug: b.serviceSlug, extraIds: b.extraIds, makeAndModel: f[`bike${i}`] })),
        additionalNotes: draft.note,
        preferredDate: draft.date,
        preferredWindow: time ? windowOf(time) : draft.window,
        preferredTime: time || undefined,
        handover: f.handover,
        handoverNote: f.handoverNote,
        customerName: f.customerName,
        customerEmail: f.customerEmail,
        customerPhone: f.customerPhone,
        noReminders: f.noReminders === "on",
        nearbyPrice: isFreeDay(draft) || undefined,
        acceptedTerms: f.acceptedTerms === "on",
        requestedEarlyStart: f.requestedEarlyStart === "on",
        acceptedAdditionalWorkPolicy: f.acceptedAdditionalWorkPolicy === "on",
      }).catch((error) => {
        // The time may have just gone, so look again.
        setCheck((n) => n + 1);
        throw error;
      }),
    );
  }

  return (
    <form key={me?.email ?? "guest"} onSubmit={submit} className="rounded-card space-y-4 border border-line bg-raised p-4">
      <dl className="space-y-1 border-b border-line pb-4">
        {draft.bikes.map((b, i) => {
          const s = getServiceBySlug(b.serviceSlug!)!;
          return (
            <div key={i}>
              <dt className="sr-only">Service</dt>
              <dd>{[s.name, ...chargeableExtras(s, b.extraIds).map((x) => x.name)].join(", ")}</dd>
            </div>
          );
        })}
        <div>
          <dt className="sr-only">When</dt>
          <dd className="text-muted">{niceDate(draft.date!)}, {time ? `arriving about ${time}` : WINDOW_LABEL[draft.window!].toLowerCase()}</dd>
        </div>
        {[["Labour", quote.subtotalPence], ["Call-out", quote.callOutPence], ["Travel", quote.travelFeePence]].map(([k, v]) =>
          v ? <div key={k} className="flex justify-between text-muted"><dt>{k}</dt><dd>{formatGBP(Number(v))}</dd></div> : null,
        )}
        <div className="flex justify-between text-lg"><dt>Total before parts</dt><dd>{formatGBP(quote.totalPence)}</dd></div>
      </dl>
      {draft.bikes.map((b, i) => (
        <Field key={i} name={`bike${i}`} label={`${BIKE_LABEL[b.type!]} bike: make and model`} minLength={2} maxLength={120} />
      ))}
      <Field name="addressLine" label={`Address and where to park (${draft.postcode})`} minLength={4} maxLength={200} autoComplete="street-address" defaultValue={sameHome ? me.address : ""} />
      <div>
        <label htmlFor="chat-place" className="mono-label">Place</label>
        <select id="chat-place" name="serviceLocation" defaultValue={sameHome ? me.place : "home"} className="field mt-1">
          <option value="home">Home</option>
          <option value="workplace">Work</option>
          <option value="other">Somewhere else</option>
        </select>
      </div>
      <HandoverFields id="chat-handover" />
      {slots?.on && <TimePicker id="chat-time" date={draft.date!} slots={slots} loading={loading} value={time} onChange={setPicked} />}
      <Field name="customerName" label="Name" minLength={2} maxLength={120} autoComplete="name" defaultValue={me?.name} />
      <Field name="customerEmail" label="Email" type="email" autoComplete="email" defaultValue={me?.email} />
      <Field name="customerPhone" label="Phone" type="tel" minLength={7} maxLength={30} autoComplete="tel" defaultValue={me?.phone} />
      <div className="space-y-3 border-t border-line pt-4 text-[15px]">
        {TICKS.map((t) => (
          <label key={t.name} className="flex gap-3">
            <input type="checkbox" name={t.name} required className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
            <span>{t.label}</span>
          </label>
        ))}
        <label className="flex gap-3">
          <input type="checkbox" name="noReminders" className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
          <span>Don't email me when my bike is next due</span>
        </label>
      </div>
      <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-70">{busy ? "Sending…" : "Send booking request"}</button>
      {error && <p role="alert" className="border-l-4 border-red-500 pl-3">{error}</p>}
      <p className="text-sm text-muted">Nothing to pay until the work is done. {CANCEL_SHORT}</p>
    </form>
  );
}

export function ChatMessageForm() {
  const { busy, error, done, send } = useSend<{ reference: string }>();
  const me = useMe();
  if (done) {
    return (
      <p role="status" className="rounded-card border-l-4 border-livery bg-raised p-4">
        Thanks, we've got it. We'll reply by email. Your reference is {done.reference}.
      </p>
    );
  }
  return (
    <form
      key={me?.email ?? "guest"}
      onSubmit={(e) => {
        e.preventDefault();
        const body = Object.fromEntries(new FormData(e.currentTarget));
        send(() => post("/api/contact", body));
      }}
      className="rounded-card space-y-4 border border-line bg-raised p-4"
    >
      <Field name="name" label="Name" minLength={2} autoComplete="name" defaultValue={me?.name} />
      <Field name="email" label="Email" type="email" autoComplete="email" defaultValue={me?.email} />
      <div>
        <label htmlFor="chat-message" className="mono-label">Message</label>
        <textarea id="chat-message" name="message" required minLength={10} maxLength={2000} rows={4} className="field mt-1" />
      </div>
      <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-70">{busy ? "Sending…" : "Send to a person"}</button>
      {error && <p role="alert" className="border-l-4 border-red-500 pl-3">{error}</p>}
    </form>
  );
}
