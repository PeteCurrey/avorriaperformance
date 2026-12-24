import { CALL_OUT_FREE_FROM_PENCE, formatGBP, getServiceBySlug } from "@/data/services";
import { calculateBookingQuote, chargeableExtras, lookupPostcodeArea } from "@/lib/booking-calculator";
import { ukPostcodeRegex } from "@/lib/validation";
import type { ChatDraft } from "@/lib/chat/types";

/** A day the van is already nearby. */
export const isFreeDay = (draft: ChatDraft) => Boolean(draft.date && draft.freeDays?.includes(draft.date));

/** The website's own calculator, so the chat can never quote a different price from the booking form. */
export function quoteDraft(draft: ChatDraft) {
  const bikes = draft.bikes.filter((b) => b.serviceSlug).map((b) => ({ serviceSlug: b.serviceSlug!, extraIds: b.extraIds }));
  return calculateBookingQuote(draft.postcode ?? "", bikes, { waiveVisitCharges: isFreeDay(draft) });
}

export function describePrice(draft: ChatDraft): string {
  const q = quoteDraft(draft);
  const added = [
    q.callOutPence ? `${formatGBP(q.callOutPence)} call-out` : "",
    q.travelFeePence ? `${formatGBP(q.travelFeePence)} travel` : "",
  ].filter(Boolean);
  const labour = formatGBP(q.subtotalPence);
  if (isFreeDay(draft)) return `${labour} before any parts, with no call-out or travel because we're already near you that day`;
  return added.length ? `${labour} labour plus ${added.join(" and ")}, so ${formatGBP(q.totalPence)} before any parts` : `${labour} before any parts`;
}

/** Why this can't be booked yet, or null. */
export function draftProblem(draft: ChatDraft): string | null {
  for (const bike of draft.bikes) {
    const service = getServiceBySlug(bike.serviceSlug ?? "");
    if (!service) return "Which service would you like?";
    if (!bike.type) return "What kind of bike is it?";
    if (!service.eligibleBicycleTypes.includes(bike.type)) return `${service.name} isn't available for that type of bike.`;
    if (service.pricePence === 0 && !chargeableExtras(service, bike.extraIds).length) return "Pick at least one job from the repairs list.";
  }
  if (!draft.postcode || !ukPostcodeRegex.test(draft.postcode)) return "What's the full postcode where the bike is?";
  const q = quoteDraft(draft);
  if (!q.meetsMinimumBooking) {
    return `The smallest booking in ${q.areaName} is ${formatGBP(lookupPostcodeArea(draft.postcode).minimumBookingPence)} of labour, and this comes to ${formatGBP(q.subtotalPence)}.`;
  }
  return null;
}

export interface Offer {
  id: string;
  /** What to say. Always true for this exact draft, with the real difference in the total. */
  text: string;
  draft: ChatDraft;
}

const STEP_UP: Record<string, { to: string; why: string }> = {
  "essential-check": { to: "essential-service", why: "The gears and brakes get adjusted too, not just checked" },
  "essential-service": { to: "standard-service", why: "The chain, cassette and rings get degreased and both wheels trued" },
};

/**
 * Honest upsells, best value first. Each one is priced by comparing two full quotes,
 * so a saved call-out or travel charge is already counted.
 */
export function findOffers(draft: ChatDraft): Offer[] {
  const current = quoteDraft(draft);
  const offers: Array<Offer & { score: number }> = [];
  const diff = (d: ChatDraft) => quoteDraft(d).totalPence - current.totalPence;
  const first = draft.bikes[0];
  const service = getServiceBySlug(first?.serviceSlug ?? "");
  if (!service || service.pricePence === 0) return [];

  const clears = (d: ChatDraft) => {
    const q = quoteDraft(d);
    const saved = [current.callOutPence && !q.callOutPence ? "call-out" : "", current.travelFeePence && !q.travelFeePence ? "travel charge" : ""].filter(Boolean);
    return saved.length ? ` The ${saved.join(" and ")} drops off, so that's counted.` : "";
  };

  if (draft.bikes.length === 1) {
    const second = { ...draft, bikes: [...draft.bikes, { ...first, extraIds: [] }] };
    const extra = diff(second);
    const saved = service.pricePence - extra;
    if (saved > 0) {
      offers.push({
        id: "second-bike",
        score: saved,
        draft: second,
        text: `Got another bike at home? A second ${service.name} on the same visit adds ${formatGBP(extra)}, not ${formatGBP(service.pricePence)}.${clears(second)} Shall I add one?`,
      });
    }
  }

  const step = STEP_UP[service.slug];
  const bigger = getServiceBySlug(step?.to ?? "");
  if (bigger && first.type && bigger.eligibleBicycleTypes.includes(first.type)) {
    const next = { ...draft, bikes: [{ ...first, serviceSlug: bigger.slug, extraIds: [] }, ...draft.bikes.slice(1)] };
    const extra = diff(next);
    const saved = bigger.pricePence - quoteDraft({ ...draft, bikes: [first] }).subtotalPence - extra;
    if (saved > 0 && current.subtotalPence < CALL_OUT_FREE_FROM_PENCE) {
      offers.push({
        id: `step-up-${bigger.slug}`,
        score: saved + 1,
        draft: next,
        text: `One option: the ${bigger.name} is ${formatGBP(extra)} more in total.${clears(next)} ${step.why}. Want that instead, or keep it as it is?`,
      });
    }
  }

  for (const x of service.optionalExtras) {
    if (first.extraIds.includes(x.id)) continue;
    const next = { ...draft, bikes: [{ ...first, extraIds: [...first.extraIds, x.id] }, ...draft.bikes.slice(1)] };
    const extra = diff(next);
    if (extra <= 0) continue;
    offers.push({
      id: x.id,
      score: x.pricePence - extra > 0 ? x.pricePence - extra : -1,
      draft: next,
      text: `You could have this done on the same visit: "${x.name}". It adds ${formatGBP(extra)} to the total.${clears(next)} Worth adding?`,
    });
  }
  return offers.sort((a, b) => b.score - a.score).map(({ id, text, draft: d }) => ({ id, text, draft: d }));
}
