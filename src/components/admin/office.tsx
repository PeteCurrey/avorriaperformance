import Link from "next/link";
import type { ReactNode } from "react";
import { Labelled } from "@/components/admin/Labelled";
import type { Mark, Party } from "@/lib/control/money";

/** The pieces the office pages share. */

export function Stats({ items }: { items: Array<{ label: string; value: ReactNode; note?: ReactNode; href?: string }> }) {
  return (
    <dl className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map((i) => {
        const inside = <><dt className="text-sm text-muted sm:text-base">{i.label}</dt><dd className="font-display mt-1 text-2xl [overflow-wrap:anywhere] sm:text-3xl">{i.value}</dd>{i.note && <dd className="mt-1 text-sm text-muted">{i.note}</dd>}</>;
        const look = "rounded-card border border-line bg-raised p-4 sm:p-5";
        return i.href ? <Link key={i.label} href={i.href} className={`${look} transition-colors hover:border-accent`}>{inside}</Link> : <div key={i.label} className={look}>{inside}</div>;
      })}
    </dl>
  );
}

const TONES = { good: "bg-[#dfe6cd] text-[#2f3a12]", wait: "bg-[#f3e3c3] text-[#4a3305]", bad: "bg-[#f1d3cb] text-[#5b1d0e]", quiet: "bg-panel text-muted" };
export const Tag = ({ tone = "quiet", children }: { tone?: keyof typeof TONES; children: ReactNode }) => <span className={`rounded-card inline-block whitespace-nowrap px-2.5 py-0.5 text-sm ${TONES[tone]}`}>{children}</span>;

export const INVOICE_TAG = { draft: ["quiet", "Draft"], void: ["quiet", "Void"], paid: ["good", "Paid"], overdue: ["bad", "Late"], owed: ["wait", "Waiting"] } as const;
export const QUOTE_TAG = { draft: ["quiet", "Draft"], sent: ["wait", "Waiting"], accepted: ["good", "Accepted"], declined: ["bad", "Turned down"], withdrawn: ["quiet", "Withdrawn"] } as const;

export const Back = ({ href, children }: { href: string; children: ReactNode }) => <p className="mb-2"><Link href={href} className="inline-block py-2 text-muted underline underline-offset-4">{children}</Link></p>;

/** One line in a list that opens a page. */
export function RowLink({ href, main, sub, end }: { href: string; main: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  return (
    <li className="border-t border-line">
      <Link href={href} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4 transition-colors hover:bg-panel/60 sm:px-2">
        <span className="min-w-0 [overflow-wrap:anywhere]">{main}{sub && <span className="block text-sm text-muted">{sub}</span>}</span>
        <span className="flex items-center gap-3">{end}</span>
      </Link>
    </li>
  );
}

export function PartyFields({ party, hint }: { party?: Partial<Party>; hint?: string }) {
  const field = (name: keyof Party, label: string, rest: React.InputHTMLAttributes<HTMLInputElement> = {}) => <Labelled id={name} label={label}><input id={name} name={name} defaultValue={party?.[name]} className="field" autoComplete="off" {...rest} /></Labelled>;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("name", "Name", { required: true, maxLength: 120 })}
      {field("company", "Business (optional)", { maxLength: 120 })}
      {field("email", "Email", { type: "email", maxLength: 200 })}
      {field("phone", "Phone", { type: "tel", maxLength: 40 })}
      <div className="sm:col-span-2"><Labelled id="address" label="Address" hint={hint}><textarea id="address" name="address" rows={3} maxLength={400} defaultValue={party?.address} className="field" /></Labelled></div>
    </div>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export function Marks({ items }: { items: Mark[] }) {
  return <ul>{items.map((m, i) => <li key={i} className="border-t border-line py-3 first:border-0"><span className="whitespace-pre-line [overflow-wrap:anywhere]">{m.what}</span><span className="block text-sm text-muted">{m.who}, {when(m.at)}</span></li>)}</ul>;
}
