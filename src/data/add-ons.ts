import { SINGLE_JOBS } from "@/data/jobs";
import { getServiceBySlug } from "@/data/services";
import type { BicycleType, ServiceExtra, ServiceItem } from "@/types/domain";

/**
 * Other work worth offering alongside each service. Every price and time comes from the
 * catalogue, so an add-on always costs the same as booking that work on its own.
 */

interface Recipe {
  /** The service it comes from, or nothing for a single job. */
  service?: string;
  /** Extras of that service, or the single job. */
  extra?: string;
  name?: string;
  description: string;
  group?: string;
  types?: BicycleType[];
}

const RECIPES: Record<string, Recipe> = {
  "add-fit": { service: "bike-setup", description: "Saddle, bars and cleats set so it fits you. You'll need to be there to ride it." },
  "add-suspension-setup": { service: "suspension", name: "Suspension set-up", description: "Sag and rebound set for your weight and how you ride. You'll need to be there.", group: "add-suspension" },
  "add-suspension-fork": { service: "suspension", extra: "fork-lower-leg", name: "Suspension set-up and fork service", description: "Adds fresh oil and foam rings in the fork. You'll need to be there.", group: "add-suspension" },
  "add-suspension-both": { service: "suspension", extra: "suspension-package", name: "Suspension set-up, fork and shock service", description: "The full set, for bikes with a rear shock. You'll need to be there.", group: "add-suspension", types: ["mountain", "e-bike"] },
  "add-bleed-pair": { service: "brake-bleeding", extra: "upgrade-to-pair-bleed", name: "Brake bleed, both brakes", description: "Fresh fluid and a firm lever, if your brakes are hydraulic." },
  "add-gears": { service: "drivetrain", name: "Gears set up", description: "Hanger checked and the shifting tested under load.", group: "add-gears" },
  "add-gears-clean": { service: "drivetrain", extra: "drivetrain-deep-clean", name: "Gears set up, with a deep clean", description: "Chain, cassette and rings cleaned as well.", group: "add-gears" },
  "add-tubeless": { service: "wheel-and-bearing", extra: "tubeless-pair", name: "Tubeless set-up, both wheels", description: "If your wheels and tyres are tubeless ready. Tape and valves are extra." },
  "add-essential": { service: "essential-service", description: "Gears, brakes and bearings adjusted, chain lubed." },
  "add-pads": { extra: "brake-pads-pair", description: "Labour. We quote for the pads first." },
  "add-tyres": { extra: "tyre-pair", description: "Your tyres, or ask us to quote for a pair." },
  "add-chain": { extra: "chain-fit", description: "Labour. We quote for the chain first." },
  "add-cassette": { extra: "cassette-fit", description: "Labour. We quote for the cassette first." },
  "add-pedals": { extra: "pedals-fit", description: "Your new pedals, fitted before we set the cleats." },
  "add-mudguards": { extra: "mudguards-fit", description: "Labour. Yours, or ask us to quote.", types: ["hybrid-commuter", "e-bike", "cargo-utility", "road", "gravel"] },
  "add-rack": { extra: "rack-fit", description: "Labour. Yours, or ask us to quote.", types: ["hybrid-commuter", "e-bike", "cargo-utility"] },
};

const SUSPENSION = ["add-suspension-setup", "add-suspension-fork", "add-suspension-both"];

/** Most useful first. Leaves out anything the service already includes or sells as an extra. */
const OFFERED: Record<string, string[]> = {
  "essential-check": ["add-bleed-pair", "add-gears", "add-gears-clean", ...SUSPENSION],
  "essential-service": ["add-bleed-pair", "add-fit", ...SUSPENSION, "add-tubeless"],
  "standard-service": ["add-bleed-pair", "add-fit", ...SUSPENSION],
  "complete-service": ["add-fit", ...SUSPENSION],
  "performance-overhaul": ["add-fit", ...SUSPENSION, "add-tubeless"],
  "brake-bleeding": ["add-pads", "add-gears", "add-gears-clean", ...SUSPENSION],
  drivetrain: ["add-chain", "add-cassette", "add-bleed-pair"],
  "wheel-and-bearing": ["add-tyres", "add-bleed-pair", "add-gears", "add-gears-clean"],
  // A new fork or shock doesn't need servicing yet.
  "bike-assembly": ["add-fit", "add-suspension-setup", "add-mudguards", "add-rack"],
  "custom-builds": ["add-fit", "add-suspension-setup", "add-tubeless"],
  suspension: ["add-bleed-pair", "add-essential", "add-fit"],
  "bike-setup": ["add-pedals", "add-essential", "add-suspension-setup"],
  "e-bike": ["add-bleed-pair", ...SUSPENSION, "add-tubeless", "add-mudguards", "add-rack"],
  repairs: ["add-bleed-pair", "add-fit"],
};

export interface AddOn extends ServiceExtra {
  types: BicycleType[];
  /** The service it comes from, whose checklist the engineer follows too. */
  serviceSlug?: string;
}

const ALL_TYPES: BicycleType[] = ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "time-trial", "cargo-utility"];

function build(id: string): AddOn {
  const r = RECIPES[id];
  const service = r.service ? getServiceBySlug(r.service) : undefined;
  const extra = r.extra ? (service?.optionalExtras ?? SINGLE_JOBS).find((x) => x.id === r.extra) : undefined;
  if ((r.service && !service) || (r.extra && !extra)) throw new Error(`Add-on ${id} isn't in the catalogue`);
  const types = service?.eligibleBicycleTypes ?? ALL_TYPES;
  return {
    id,
    name: r.name ?? service?.name ?? extra!.name,
    description: r.description,
    pricePence: (service?.pricePence ?? 0) + (extra?.pricePence ?? 0),
    minutes: (service?.estimatedDurationMinutes ?? 0) + (extra?.minutes ?? 0),
    ...(r.group ? { group: r.group } : {}),
    types: r.types ? types.filter((t) => r.types!.includes(t)) : types,
    ...(r.service ? { serviceSlug: r.service } : {}),
  };
}

const ADD_ONS: Record<string, AddOn> = Object.fromEntries(Object.keys(RECIPES).map((id) => [id, build(id)]));

/** What to offer with a service. Leave the type out to get every add-on it could have. */
export function addOnsFor(service: Pick<ServiceItem, "slug">, type?: BicycleType): AddOn[] {
  return (OFFERED[service.slug] ?? []).map((id) => ADD_ONS[id]).filter((a) => !type || a.types.includes(type));
}

/** Everything that can go with a service on this type of bike: its own extras, then the add-ons. */
export const allExtras = (service: ServiceItem, type?: BicycleType): ServiceExtra[] => [...service.optionalExtras, ...addOnsFor(service, type)];

/** The engineer's checklist: the service, then any service added on top. */
export function checksFor(service: ServiceItem | undefined, extraIds: string[]): string[] {
  if (!service) return [];
  const added = addOnsFor(service).filter((a) => a.serviceSlug && extraIds.includes(a.id));
  return [...new Set([...service.includedChecks, ...added.flatMap((a) => getServiceBySlug(a.serviceSlug!)!.includedChecks)])];
}

/** The next service up, and what it adds. */
export const STEP_UP: Record<string, { to: string; why: string }> = {
  "essential-check": { to: "essential-service", why: "The gears and brakes get adjusted too, not just checked" },
  "essential-service": { to: "standard-service", why: "The chain, cassette and rings get degreased and both wheels trued" },
  "standard-service": { to: "complete-service", why: "The drivetrain is cleaned off the bike and the bearings get fresh grease" },
  "complete-service": { to: "performance-overhaul", why: "The bike is stripped and rebuilt, with both hydraulic brakes bled" },
};

/** The same work under different ids, because some services sell it as their own extra. */
const SAME_WORK = [
  ["add-bleed-pair", "pair-bleed-addon"],
  ["add-tubeless", "tubeless-pair-standard", "tubeless-pair-addon", "tubeless-pair-pdi"],
];

/** Keeps what was picked when the service or type of bike changes, as far as the new one offers it. */
export function carryExtras(extraIds: string[], to: ServiceItem, type: BicycleType): { kept: string[]; dropped: string[] } {
  const offered = allExtras(to, type).map((x) => x.id);
  const kept: string[] = [];
  const dropped: string[] = [];
  for (const id of extraIds) {
    const match = offered.includes(id) ? id : SAME_WORK.find((ids) => ids.includes(id))?.find((x) => offered.includes(x));
    if (match) kept.push(match);
    else dropped.push(id);
  }
  return { kept: [...new Set(kept)], dropped };
}
