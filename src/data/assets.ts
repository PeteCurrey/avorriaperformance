import { AssetRecord } from "@/types/domain";

/**
 * Avorria Asset Register.
 * Includes the master-reference Mercedes-Benz Sprinter L3H2 mobile workshop concept
 * alongside provisional editorial engineering photography.
 */
export const ASSET_REGISTER: Record<string, AssetRecord> = {
  "sprinter-van": {
    id: "sprinter-van",
    src: "/images/avorria-sprinter-van.jpg",
    alt: "AVORRIA Performance Engineering Mercedes-Benz Sprinter L3H2 mobile workshop in matte graphite with muted sage geometric graphics and all-terrain wheels",
    category: "workshop",
    status: "commissioned",
    license: "Avorria Master Brand Reference Asset",
    notes: "Master physical vehicle identity: Mercedes-Benz Sprinter L3H2 long-wheelbase high-roof in matte graphite (#292C2D) and muted sage (#89917A).",
  },
  "hero-workshop": {
    id: "hero-workshop",
    src: "/images/hero-workshop.jpg",
    alt: "Matte carbon road bicycle mounted on a precision workshop stand in architectural daylight",
    category: "hero",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Provisional studio bicycle photography.",
  },
  "service-essential": {
    id: "service-essential",
    src: "/images/service-essential.jpg",
    alt: "Precision rear derailleur and cassette calibration with calibrated torque wrench",
    category: "service",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Provisional drivetrain engineering close-up.",
  },
  "service-complete": {
    id: "service-complete",
    src: "/images/service-complete.jpg",
    alt: "Gravel bicycle wheelset, hydraulic disc rotor and hub assembly on precision truing stand",
    category: "service",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Provisional wheel and brake inspection photography.",
  },
  "service-performance": {
    id: "service-performance",
    src: "/images/service-performance.jpg",
    alt: "Integrated carbon road bicycle cockpit and hydraulic brake lever detail",
    category: "performance",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Provisional performance engineering cockpit detail.",
  },
  "service-suspension": {
    id: "service-suspension",
    src: "/images/service-suspension.jpg",
    alt: "Mountain bike suspension fork stanchion, seals and CNC adjustment dial",
    category: "performance",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Provisional suspension service photography.",
  },
  "workshop-van": {
    id: "workshop-van",
    src: "/images/avorria-sprinter-van.jpg",
    alt: "AVORRIA Performance Engineering Mercedes-Benz Sprinter L3H2 mobile workshop",
    category: "workshop",
    status: "commissioned",
    license: "Avorria Master Brand Reference Asset",
    notes: "Master Sprinter L3H2 vehicle reference.",
  },
};

export function getAsset(id: string): AssetRecord {
  return ASSET_REGISTER[id] ?? ASSET_REGISTER["sprinter-van"];
}
