"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

type Result = { ok?: string; error?: string; link?: string };

const Saving = createContext(false);

/** A form that saves on the server and says what happened underneath. */
export function ActionForm({
  action,
  children,
  className = "",
  confirm,
  reset,
  showLink,
  go,
}: {
  action: (previous: Result, form: FormData) => Promise<Result>;
  children: ReactNode;
  className?: string;
  /** Asks first, for anything that can't be undone. */
  confirm?: string;
  /** Empties the form once it's saved. */
  reset?: boolean;
  /** Shows a returned link as one to follow, not one to copy. */
  showLink?: boolean;
  /** Goes straight to a returned link, such as a payment page. */
  go?: boolean;
}) {
  const [result, run, saving] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset && result.ok) ref.current?.reset();
  }, [result, reset]);
  useEffect(() => {
    if (go && result.link) window.location.assign(result.link);
  }, [result, go]);
  return (
    <form
      ref={ref}
      action={run}
      onSubmit={(e) => {
        // Sent by hand, because React empties a form after its action, and a typo shouldn't cost you your typing.
        e.preventDefault();
        if (saving || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => run(data));
      }}
      className={className}
    >
      <Saving value={saving}>{children}</Saving>
      <div aria-live="polite" className="col-span-full w-full empty:hidden">
        {result.error && <p className="border-l-4 border-red-600 pl-3">{result.error}</p>}
        {result.ok && <p className="border-l-4 border-livery pl-3">{result.ok}</p>}
        {result.link && showLink && <a href={result.link} className="btn btn-outline mt-3">Open the link</a>}
        {result.link && go && <p role="status">Opening the payment page…</p>}
        {result.link && !showLink && !go && <input readOnly aria-label="One-time link" value={result.link} onFocus={(e) => e.currentTarget.select()} className="field mt-2" />}
      </div>
    </form>
  );
}

const never = () => () => {};

/** `waits` keeps the button off until the page has finished loading, for forms that can't work before then. */
export function SubmitButton({ children, kind = "primary", name, value, waits }: { children: ReactNode; kind?: "primary" | "outline"; name?: string; value?: string; waits?: boolean }) {
  const pending = useContext(Saving);
  const ready = useSyncExternalStore(never, () => true, () => !waits);
  return (
    <button type="submit" name={name} value={value} disabled={pending || !ready} className={`btn ${kind === "primary" ? "btn-primary" : "btn-outline"} disabled:opacity-60`}>
      {pending ? "Saving…" : children}
    </button>
  );
}
