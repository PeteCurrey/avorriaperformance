import { FIT_WITH_SERVICE, SINGLE_JOBS } from "@/data/jobs";
import { ServiceItem } from "@/types/domain";

/** One charge per visit, however many bikes, when the labour comes to less than the threshold. */
export const CALL_OUT_PENCE = 1500;
export const CALL_OUT_FREE_FROM_PENCE = 10000;
export const CALL_OUT_NOTE = `Visits under £${CALL_OUT_FREE_FROM_PENCE / 100} of labour have a £${CALL_OUT_PENCE / 100} call-out charge.`;

/**
 * Central, configurable Avorria Service Catalogue.
 * All prices are stored in GBP pence and are launch prices.
 * Updating a price or description here propagates across every route and booking calculation.
 */
export const SERVICE_CATALOGUE: ServiceItem[] = [
  {
    slug: "essential-check",
    code: "AV-CHK-01",
    name: "Essential Check",
    shortTagline: "Safety check before an event, or after a winter in the shed.",
    description:
      "We go over the frame, brakes, tyres and every bolt that matters, then tell you what needs doing and what can wait.",
    category: "core-servicing",
    pricePence: 4000,
    priceType: "fixed",
    estimatedDurationMinutes: 45,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "time-trial", "cargo-utility"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "tubeless-topup", name: "Tubeless sealant top-up, both wheels", pricePence: 1700, minutes: 20, description: "Fresh sealant and a valve check." },
    ],
    includedChecks: [
      "Frame, fork, bars and stem checked for damage",
      "Brake pads measured and rotors checked for rub",
      "Chain measured and shifting checked",
      "Key bolts set with a torque wrench",
      "Tyres, pressures and wheel straightness checked",
      "Readings saved to your Bike Passport",
    ],
    serviceExclusions: [
      "New parts and brake bleeding",
      "Hub or fork internals",
      "E-bike software or battery testing",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/essential-check",
    imageAssetId: "service-safety-check",
  },
  {
    slug: "essential-service",
    code: "AV-SRV-02",
    name: "Essential Service",
    shortTagline: "Gears, brakes and bearings adjusted, chain lubed.",
    description:
      "The regular service for a bike that's ridden most weeks. It comes back shifting cleanly and stopping predictably.",
    category: "core-servicing",
    pricePence: 5600,
    priceType: "fixed",
    estimatedDurationMinutes: 60,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "gear-cable-replace", name: "New gear cable, each", pricePence: 2900, minutes: 35, description: "Stainless inner cable, fitted and tensioned." },
      ...FIT_WITH_SERVICE,
      { id: "bar-tape-wrap", name: "Bar tape fitted", pricePence: 2900, minutes: 45, description: "Your tape or ours." },
    ],
    includedChecks: [
      "Everything in the Essential Check",
      "Gears indexed and hanger alignment checked",
      "Brakes centred and adjusted",
      "Chain wiped down and lubed",
      "Headset, bottom bracket and wheel bearing play adjusted",
      "Wheels checked for wobble and loose spokes",
    ],
    serviceExclusions: [
      "New chains, cassettes, bearings or cables",
      "Drivetrain degrease and wheel truing (see Standard Service)",
      "Hydraulic brake bleed",
      "Fork or shock internals",
    ],
    bookingEligible: true,
    published: true,
    featuredOnHome: true,
    routePath: "/services/essential-service",
    imageAssetId: "service-essential",
  },
  {
    slug: "standard-service",
    code: "AV-SRV-13",
    name: "Standard Service",
    shortTagline: "An Essential Service plus a full degrease and both wheels trued.",
    description:
      "For a bike that's been ridden regularly and feels a bit tired. We degrease the drivetrain and true both wheels as well as setting everything up.",
    category: "core-servicing",
    pricePence: 11400,
    priceType: "fixed",
    estimatedDurationMinutes: 120,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      ...FIT_WITH_SERVICE,
      { id: "tubeless-pair-standard", name: "Tubeless set-up, both wheels", pricePence: 6300, minutes: 75, description: "Tyres, tape and valves are extra." },
    ],
    includedChecks: [
      "Everything in the Essential Service",
      "Chain, cassette and rings degreased on the bike",
      "Both wheels trued in the stand",
      "Derailleur hanger checked with a gauge",
      "Wear readings saved to your Bike Passport",
    ],
    serviceExclusions: [
      "New chains, cassettes, bearings or cables",
      "Bearings stripped and regreased (see Complete Service)",
      "Hydraulic brake bleed",
    ],
    bookingEligible: true,
    published: true,
    featuredOnHome: true,
    routePath: "/services/standard-service",
    imageAssetId: "service-drivetrain",
  },
  {
    slug: "complete-service",
    code: "AV-SRV-03",
    name: "Complete Service",
    shortTagline: "Bearings cleaned and regreased, drivetrain cleaned off the bike.",
    description:
      "For bikes that do big miles or get ridden all winter. The drivetrain comes off for a deep clean and the bearings get fresh grease.",
    category: "core-servicing",
    pricePence: 17100,
    priceType: "fixed",
    estimatedDurationMinutes: 180,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "hydraulic-certified",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "pair-bleed-addon", name: "Bleed both hydraulic brakes", pricePence: 5200, minutes: 60, description: "Cheaper than booking it alone." },
      { id: "tubeless-pair-addon", name: "Tubeless set-up, both wheels", pricePence: 6300, minutes: 75, description: "Tape, valves and fresh sealant." },
    ],
    includedChecks: [
      "Everything in the Standard Service",
      "Chain, cassette, rings and jockey wheels cleaned off the bike",
      "Headset, bottom bracket and hub bearings cleaned and regreased",
      "Derailleur hanger straightened with a gauge",
      "Every bolt torque-checked, then a test ride",
      "Full set of wear readings in your Bike Passport",
    ],
    serviceExclusions: [
      "New bearings, chains, cassettes or hoses",
      "Full strip-down of bikes with hoses through the headset (see Performance Overhaul)",
      "Suspension damper rebuilds",
    ],
    bookingEligible: true,
    published: true,
    featuredOnHome: true,
    routePath: "/services/complete-service",
    imageAssetId: "service-complete",
  },
  {
    slug: "performance-overhaul",
    code: "AV-PRF-04",
    name: "Performance Overhaul",
    shortTagline: "Stripped, rebuilt and set up for racing or big miles.",
    description:
      "We take the bike apart, clean and check every part, and build it back up with fresh grease and bled brakes.",
    category: "performance-engineering",
    pricePence: 31600,
    priceType: "fixed",
    estimatedDurationMinutes: 300,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "workshop-build",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "wax-chain-prep", name: "Waxed chain", pricePence: 5200, minutes: 60, description: "Stripped clean, then hot waxed." },
    ],
    includedChecks: [
      "Bike stripped, degreased and inspected",
      "Fresh grease or anti-seize on every thread and joint",
      "Both hydraulic brakes bled and pistons freed",
      "Wheels trued, spoke tension balanced and hubs serviced",
      "Mechanical or electronic gears set up and updated",
      "Full wear report with what's due next",
    ],
    serviceExclusions: [
      "New wear parts and bearings",
      "New hoses through the frame or bars",
    ],
    bookingEligible: true,
    published: true,
    featuredOnHome: true,
    routePath: "/services/performance-overhaul",
    imageAssetId: "workshop-tools",
  },
  {
    slug: "brake-bleeding",
    code: "AV-HYD-05",
    name: "Brake Bleed",
    shortTagline: "Fresh fluid, clean pistons and a firm lever. £40 for one, £75 for both.",
    description:
      "If the lever pulls to the bar or the bite point wanders, there's air or old fluid in the system. We flush it and set the lever how you like it.",
    category: "precision-repairs",
    pricePence: 4000,
    priceType: "from",
    estimatedDurationMinutes: 45,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "cargo-utility"],
    requiredTechnicianCapability: "hydraulic-certified",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "upgrade-to-pair-bleed", name: "Do both brakes", pricePence: 3500, minutes: 30, description: "£75 in total." },
    ],
    includedChecks: [
      "Old fluid flushed and replaced",
      "Pistons cleaned and freed",
      "Rotors checked for bends and contamination",
      "Lever reach and bite point matched",
    ],
    serviceExclusions: [
      "New pads or rotors",
      "Damaged hoses or leaking calipers",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/brake-bleeding",
    imageAssetId: "service-brakes",
  },
  {
    slug: "drivetrain",
    code: "AV-DRV-06",
    name: "Gears & Drivetrain",
    shortTagline: "Gears set up for £32, or £84 with a deep clean.",
    description:
      "For skipping, clicking or slow shifts. We check the hanger and the chain first, since those cause most of it.",
    category: "precision-repairs",
    pricePence: 3200,
    priceType: "from",
    estimatedDurationMinutes: 40,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "drivetrain-deep-clean", name: "Add a deep clean", pricePence: 5200, minutes: 60, description: "£84 in total. Chain, cassette and rings." },
    ],
    includedChecks: [
      "Derailleur hanger alignment checked",
      "Limits and B-tension set",
      "Chain wear measured",
      "Shifting tested under load",
    ],
    serviceExclusions: [
      "New chains, cassettes, jockey wheels or hangers",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/drivetrain",
    imageAssetId: "service-drivetrain",
  },
  {
    slug: "wheel-and-bearing",
    code: "AV-WHL-07",
    name: "Wheels & Tubeless",
    shortTagline: "Wheel truing from £29. Tubeless set-up £35 for one, £63 for both.",
    description:
      "Wobbly wheels straightened, tubeless tyres sealed and hubs checked for play.",
    category: "precision-repairs",
    pricePence: 2900,
    priceType: "from",
    estimatedDurationMinutes: 45,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "time-trial"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "wheel-major", group: "wheel-job", name: "Badly buckled wheel", pricePence: 1700, minutes: 30, description: "£46 in total." },
      { id: "tubeless-single", group: "wheel-job", name: "Tubeless, one wheel", pricePence: 600, description: "£35 in total." },
      { id: "tubeless-pair", group: "wheel-job", name: "Tubeless, both wheels", pricePence: 3400, minutes: 30, description: "£63 in total." },
    ],
    includedChecks: [
      "Wheel trued in a stand with gauges",
      "Spoke tension checked",
      "Rim tape and valve checked for tubeless",
      "Hub checked for play and roughness",
    ],
    serviceExclusions: [
      "Full wheel builds, or badly dented rims",
      "Tubeless tyres and valves",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/wheel-and-bearing",
    imageAssetId: "service-wheelbuilding",
  },
  {
    slug: "bike-assembly",
    code: "AV-ASM-08",
    name: "New Bike Build",
    shortTagline: "A boxed bike built, checked and ready to ride.",
    description:
      "Bought online? We build it at your door, set it up and check it's safe before the first ride.",
    category: "core-servicing",
    pricePence: 6300,
    priceType: "from",
    estimatedDurationMinutes: 90,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "cargo-utility"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "premium-build", name: "Premium build", pricePence: 4600, minutes: 60, description: "£109 in total. For electronic gears, hidden hoses or a high-end bike." },
      { id: "tubeless-pair-pdi", name: "Set the new tyres up tubeless", pricePence: 6300, minutes: 75, description: "Both wheels, if they're tubeless ready." },
    ],
    includedChecks: [
      "Unboxed and checked for transit damage",
      "Built with every bolt set to the maker's torque",
      "Gears and brakes set up",
      "Saddle and bars set to your height",
      "Safety checklist signed and saved to your Bike Passport",
    ],
    serviceExclusions: [
      "Factory faults or missing parts",
      "Cutting hoses inside the bars (see Custom Builds)",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/bike-assembly",
    imageAssetId: "workshop-interior",
  },
  {
    slug: "suspension",
    code: "AV-SUS-09",
    name: "Suspension Setup & Servicing",
    shortTagline: "Set up for your weight from £52. Fork service £75, shock service £63.",
    description:
      "We set sag and rebound for your weight and how you ride, and service forks and shocks before worn seals damage them.",
    category: "suspension",
    pricePence: 5200,
    priceType: "from",
    estimatedDurationMinutes: 60,
    eligibleBicycleTypes: ["mountain", "gravel", "e-bike"],
    requiredTechnicianCapability: "suspension-specialist",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "fork-lower-leg", group: "suspension-job", name: "Fork lower-leg service", pricePence: 2300, minutes: 45, description: "£75 in total. Fresh oil, foam rings and wipers cleaned." },
      { id: "shock-air-can", group: "suspension-job", name: "Shock air-can service", pricePence: 1100, minutes: 30, description: "£63 in total. Cleaned, greased and reset." },
      { id: "suspension-package", group: "suspension-job", name: "Fork and shock together", pricePence: 8600, minutes: 90, description: "£138 in total, set-up included." },
    ],
    includedChecks: [
      "Sag, air pressure and volume spacers set",
      "Rebound and compression set to a baseline",
      "Stanchions, seals and bushings checked for wear",
      "Settings saved to your Bike Passport",
    ],
    serviceExclusions: [
      "Damper rebuilds, which go to a specialist and are quoted first",
      "Seal kits, unless you approve them",
    ],
    bookingEligible: true,
    published: true,
    featuredOnHome: true,
    routePath: "/performance/suspension",
    imageAssetId: "service-suspension",
  },
  {
    slug: "bike-setup",
    code: "AV-SET-10",
    name: "Bike Fit & Set-up",
    shortTagline: "Saddle, bars and cleats set so the bike fits you.",
    description:
      "A 90-minute session on your own bike to sort reach, saddle height and cleats, with every measurement written down.",
    category: "performance-engineering",
    pricePence: 14400,
    priceType: "fixed",
    estimatedDurationMinutes: 90,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "time-trial"],
    requiredTechnicianCapability: "workshop-build",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [],
    includedChecks: [
      "Riding position checked from both sides",
      "Cleat angle and position set",
      "Saddle height, tilt and setback set",
      "Bar height, reach and lever angle set",
      "Measurements saved to your Bike Passport",
    ],
    serviceExclusions: [
      "Medical or physiotherapy advice",
      "New stems, saddles or bars",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/performance/bike-setup",
    imageAssetId: "service-performance",
  },
  {
    slug: "custom-builds",
    code: "AV-BLD-11",
    name: "Custom Builds",
    shortTagline: "Your frame and parts, built up from bare.",
    description:
      "Bring us a frame and a box of parts, or ask us to source them. We prepare the frame, build it and give you a full record of what went in.",
    category: "performance-engineering",
    pricePence: 20700,
    priceType: "from",
    estimatedDurationMinutes: 240,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "time-trial"],
    requiredTechnicianCapability: "workshop-build",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "full-suspension-build", name: "Full-suspension frame", pricePence: 5200, minutes: 60, description: "£259 in total." },
    ],
    includedChecks: [
      "Frame threads and faces checked, bearings fitted",
      "Hoses routed, cut to length and bled",
      "Groupset fitted, updated and indexed",
      "Bars, stem and wheels fitted to torque",
      "Full build record in your Bike Passport",
    ],
    serviceExclusions: [
      "The frame and parts themselves",
      "Full-frame protection film",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/performance/custom-builds",
    imageAssetId: "hero-workshop",
  },
  {
    slug: "e-bike",
    code: "AV-EBK-12",
    name: "E-bike Service",
    shortTagline: "Brakes, drivetrain and motor mounts, checked for the extra load.",
    description:
      "E-bikes are heavier and pull harder, so chains and pads wear faster. We work on Bosch, Shimano Steps, Mahle and Fazua bikes.",
    category: "performance-engineering",
    pricePence: 7900,
    priceType: "from",
    estimatedDurationMinutes: 90,
    eligibleBicycleTypes: ["e-bike", "cargo-utility"],
    requiredTechnicianCapability: "ebike-diagnostics",
    capabilityVerifiedForLaunch: true,
    optionalExtras: [
      { id: "ebike-standard", group: "ebike-level", name: "Standard level", pricePence: 4600, minutes: 60, description: "£125 in total. Adds a full degrease, both wheels trued and a road test in each assist mode." },
      { id: "ebike-premium", group: "ebike-level", name: "Premium level", pricePence: 11500, minutes: 150, description: "£194 in total. Adds the drivetrain cleaned off the bike and bearings regreased." },
    ],
    includedChecks: [
      "Everything in the Essential Service",
      "Chain, cassette and rings measured",
      "Pads and rotors measured, brakes checked",
      "Motor bolts torque-checked and wiring looked over",
      "Battery lock, housing and contacts checked",
    ],
    serviceExclusions: [
      "Opening or repairing batteries",
      "Maker-only software, unless we confirm it for your motor first",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/performance/e-bike",
    imageAssetId: "service-ebike",
  },
  {
    slug: "repairs",
    code: "AV-REP-14",
    name: "Repairs & Fitting",
    shortTagline: "Punctures, chains, pads, tyres and other single jobs.",
    description:
      "Know what needs doing? Pick the jobs and see the price. You can add as many as you like to one visit. The smallest visit is £40 of labour where travel is free, and more further out.",
    category: "precision-repairs",
    pricePence: 0,
    priceType: "from",
    estimatedDurationMinutes: 0,
    eligibleBicycleTypes: ["road", "gravel", "mountain", "e-bike", "hybrid-commuter", "time-trial", "cargo-utility"],
    requiredTechnicianCapability: "routine-mobile",
    capabilityVerifiedForLaunch: true,
    optionalExtras: SINGLE_JOBS,
    includedChecks: [
      "Each job done to the maker's torque and settings",
      "A quick safety look over the bike",
      "The work saved to your Bike Passport",
    ],
    serviceExclusions: [
      "The parts themselves, unless you ask us to supply them",
      "Cables and hoses inside the frame, which we quote for first",
    ],
    bookingEligible: true,
    published: true,
    routePath: "/services/repairs",
    imageAssetId: "workshop-tools",
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICE_CATALOGUE.find((item) => item.slug === slug && item.published);
}

export function getPublishedServices(): ServiceItem[] {
  return SERVICE_CATALOGUE.filter((item) => item.published);
}

export function formatGBP(pence: number): string {
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
}

/** The price to show for a service. Repairs & Fitting has no price until jobs are picked. */
export function priceLabel(s: Pick<ServiceItem, "pricePence" | "priceType">): string {
  if (s.pricePence === 0) return "Priced by job";
  return `${s.priceType === "from" ? "From " : ""}${formatGBP(s.pricePence)}`;
}
