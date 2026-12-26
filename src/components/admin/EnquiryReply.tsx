"use client";

import { useState, useTransition } from "react";
import { draftReplyAction, replyEnquiryAction } from "@/app/admin/(desk)/office-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";

/** Write a reply, or have one drafted. It only goes when someone sends it. */
export function EnquiryReply({ reference }: { reference: string }) {
  const [text, setText] = useState("");
  const [steer, setSteer] = useState("");
  const [note, setNote] = useState("");
  const [drafting, start] = useTransition();
  const draft = () => {
    if (text.trim() && !window.confirm("Replace what you've written?")) return;
    start(async () => {
      setNote("");
      try {
        const r = await draftReplyAction(reference, steer);
        if (r.text) setText(r.text);
        setNote(r.error ?? (r.ai ? "Drafted by AI. Check it before you send it." : "A starting point. Fill in the gaps in square brackets."));
      } catch {
        setNote("That didn't work. Try again, or write it yourself.");
      }
    });
  };
  return (
    <details className="mt-2 max-w-2xl">
      <summary className="min-h-11 w-fit cursor-pointer py-2 underline underline-offset-4">Write a reply</summary>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56"><label htmlFor={`steer-${reference}`} className="mono-label">What should it say? (optional)</label><input id={`steer-${reference}`} value={steer} onChange={(e) => setSteer(e.target.value)} maxLength={500} placeholder="Yes, we can do Tuesday" className="field mt-2" /></div>
        <button type="button" onClick={draft} disabled={drafting} className="btn btn-outline disabled:opacity-60">{drafting ? "Drafting…" : "Draft it for me"}</button>
      </div>
      <p aria-live="polite" className="mt-3 border-l-4 border-livery pl-3 empty:hidden">{note}</p>
      <ActionForm action={replyEnquiryAction.bind(null, reference)} className="mt-4 grid gap-3">
        <div><label htmlFor={`reply-${reference}`} className="mono-label">Your reply</label><textarea id={`reply-${reference}`} name="reply" value={text} onChange={(e) => setText(e.target.value)} rows={9} maxLength={4000} className="field mt-2" /></div>
        <div><SubmitButton>Send the reply</SubmitButton></div>
      </ActionForm>
    </details>
  );
}
