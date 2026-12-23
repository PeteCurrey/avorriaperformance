import { MembershipPlan } from "@/types/domain";
import { getServiceBySlug } from "@/data/services";

/**
 * Avorria Care: one membership, two paid levels, priced per bike.
 * Prices are proposals until billing goes live. The rule to keep: a year of Care must
 * cost less than booking the same visits separately (see CARE_VISITS and its test).
 */
export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: "avorria-free",
    slug: "avorria-free",
    name: "Bike Passport",
    tagline: "A service record for every bike we work on.",
    monthlyPricePence: 0,
    annualPricePence: 0,
    status: "active_free",
    priorityWindow: "Standard booking",
    labourDiscountPercent: 0,
    includedAnnualChecks: 0,
    features: ["Full service history", "Wear readings from each visit", "Reminders when something is due"],
    exclusions: [],
    fairUseSummary: "Free with any visit.",
  },
  {
    id: "avorria-plus",
    slug: "avorria-plus",
    name: "Care",
    tagline: "For bikes ridden most weeks.",
    monthlyPricePence: 1700,
    annualPricePence: 18700,
    status: "proposed_stripe_gated",
    priorityWindow: "Booked ahead of non-members",
    labourDiscountPercent: 10,
    includedAnnualChecks: 0,
    features: [
      "No call-out or travel charge anywhere we cover",
      "10% off any other labour",
      "Booked ahead of non-members",
      "We suggest the date for each visit, so you don't have to remember",
    ],
    exclusions: ["Replacement parts", "Crash damage"],
    fairUseSummary: "One bike per plan. Twelve-month term.",
  },
  {
    id: "avorria-performance",
    slug: "avorria-performance",
    name: "Care Performance",
    tagline: "For high mileage, racing and expensive bikes.",
    monthlyPricePence: 2900,
    annualPricePence: 31900,
    status: "proposed_stripe_gated",
    priorityWindow: "First call on new slots",
    labourDiscountPercent: 15,
    includedAnnualChecks: 1,
    features: [
      "No call-out or travel charge anywhere we cover",
      "15% off any other labour, including suspension",
      "First call on new slots",
      "Pre-event check timed around your calendar",
    ],
    exclusions: ["Replacement parts", "Crash damage"],
    fairUseSummary: "One bike per plan. Twelve-month term.",
  },
];

export interface CareVisit {
  label: string;
  pence: number;
}

const price = (slug: string) => getServiceBySlug(slug)!.pricePence;
/** Both brakes: the single bleed plus the catalogue's upgrade-to-pair extra. */
const pairBleed =
  price("brake-bleeding") +
  getServiceBySlug("brake-bleeding")!.optionalExtras.find((e) => e.id === "upgrade-to-pair-bleed")!.pricePence;

/** What each paid plan includes in a year, valued at the normal booking price. */
export const CARE_VISITS: Record<"avorria-plus" | "avorria-performance", CareVisit[]> = {
  "avorria-plus": [
    { label: "Complete Service", pence: price("complete-service") },
    { label: "Essential Service", pence: price("essential-service") },
  ],
  "avorria-performance": [
    { label: "Performance Overhaul", pence: price("performance-overhaul") },
    { label: "Essential Service", pence: price("essential-service") },
    { label: "Essential Check before an event", pence: price("essential-check") },
    { label: "Brake bleed, front and rear", pence: pairBleed },
  ],
};
