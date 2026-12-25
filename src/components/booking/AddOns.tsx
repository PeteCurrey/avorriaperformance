"use client";

import Link from "next/link";
import { allExtras, carryExtras, STEP_UP } from "@/data/add-ons";
import { CARE_VISITS, MEMBERSHIP_PLANS } from "@/data/memberships";
import { formatGBP, getServiceBySlug } from "@/data/services";
import type { QuoteSummary } from "@/lib/booking-calculator";
import type { BicycleType, ServiceExtra } from "@/types/domain";

/** What a change does to the whole visit, with any call-out or travel it takes off. */
export function saving(now: QuoteSummary, next: QuoteSummary): string {
  const off = [
    now.callOutPence > next.callOutPence && `${formatGBP(now.callOutPence)} call-out`,
    now.travelFeePence > next.travelFeePence && `${formatGBP(now.travelFeePence)} travel charge`,
  ].filter(Boolean);
  return off.length ? `Takes off your ${off.join(" and ")}` : "";
}

export function ExtraRow({ extra, checked, onToggle, plus = true, note }: { extra: ServiceExtra; checked: boolean; onToggle: () => void; plus?: boolean; note?: string }) {
  return (
    <label className="rounded-card flex cursor-pointer items-start gap-3 border border-line bg-raised p-3 text-sm has-[:checked]:border-accent">
      <input type="checkbox" checked={checked} onChange={onToggle} className="mt-1 accent-accent" />
      <span className="flex-1">
        <span className="text-ink">{extra.name}</span>
        <span className="block text-xs text-muted">{extra.description}</span>
        {note && <span className="mt-1 block text-xs text-accent">{note}</span>}
      </span>
      <span className="font-mono text-xs text-ink">
        {plus && "+"}
        {formatGBP(extra.pricePence)}
      </span>
    </label>
  );
}

/** One step up from the service they've picked, priced as the real difference in the total. */
export function StepUp({ slug, type, extraIds, now, quoteWith, onSwitch }: {
  slug: string;
  type: BicycleType;
  extraIds: string[];
  now: QuoteSummary;
  quoteWith: (slug: string, extraIds: string[]) => QuoteSummary;
  onSwitch: (slug: string) => void;
}) {
  const from = getServiceBySlug(slug);
  const step = STEP_UP[slug];
  const to = step && getServiceBySlug(step.to);
  if (!from || !to || !to.eligibleBicycleTypes.includes(type)) return null;
  const { kept, dropped } = carryExtras(extraIds, to, type);
  const next = quoteWith(to.slug, kept);
  const more = next.totalPence - now.totalPence;
  if (more <= 0) return null;
  const lost = allExtras(from, type).filter((x) => dropped.includes(x.id)).map((x) => x.name);
  const off = saving(now, next);
  return (
    <div className="rounded-card flex flex-wrap items-center justify-between gap-4 border-l-4 border-livery bg-raised p-4">
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-ink">{to.name} for {formatGBP(more)} more</p>
        <p className="mt-1 text-sm text-muted">{step.why}.{off && ` ${off}, which is already counted.`}</p>
        {lost.length > 0 && <p className="mt-1 text-sm text-muted">This takes off: {lost.join(", ")}.</p>}
      </div>
      <button type="button" onClick={() => onSwitch(to.slug)} className="btn btn-outline">Switch to this</button>
    </div>
  );
}

export type CarePick = "avorria-plus" | "avorria-performance";

/** Care isn't on sale yet, so this joins the list and takes no money. */
export function CareOffer({ value, onChange }: { value: CarePick | null; onChange: (v: CarePick | null) => void }) {
  return (
    <section className="rounded-card border border-line bg-raised p-7 sm:p-8">
      <h2 className="font-display text-xl text-ink">Want us to look after it all year?</h2>
      <p className="mt-2 text-muted">
        Avorria Care spreads the year's servicing into monthly payments. It isn't on sale yet. Pick a plan and we'll email you before it opens. It doesn't change today's price or commit you to anything.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {(["avorria-plus", "avorria-performance"] as const).map((id) => {
          const plan = MEMBERSHIP_PLANS.find((p) => p.id === id)!;
          const separately = CARE_VISITS[id].reduce((n, v) => n + v.pence, 0);
          return (
            <label key={id} className="rounded-card flex cursor-pointer items-start gap-3 border border-line bg-page p-4 text-sm has-[:checked]:border-accent">
              <input type="checkbox" checked={value === id} onChange={() => onChange(value === id ? null : id)} aria-label={`Tell me when ${plan.name} opens`} className="mt-1 accent-accent" />
              <span className="flex-1">
                <span className="flex flex-wrap justify-between gap-x-3 text-base text-ink">
                  {plan.name}
                  <span>{formatGBP(plan.monthlyPricePence)} a month</span>
                </span>
                <span className="mt-1 block text-muted">Every year: {CARE_VISITS[id].map((v) => v.label).join(", ")}.</span>
                <span className="mt-1 block text-muted">{formatGBP(plan.monthlyPricePence * 12)} a year per bike, or {formatGBP(separately)} booked separately. No call-out or travel charge.</span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-4 text-sm"><Link href="/memberships" target="_blank" className="underline underline-offset-4 hover:text-accent">See what's in each plan</Link> <span className="text-muted">(opens in a new tab)</span></p>
    </section>
  );
}
