import { AssetRecord } from "@/types/domain";

/**
 * Avorria Asset Register.
 * Includes the master-reference Mercedes-Benz Sprinter L3H2 mobile workshop photography
 * alongside cohesive dark-toned editorial engineering photography.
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
  "workshop-sunrise": {
    id: "workshop-sunrise",
    src: "/images/avorria-workshop-sunrise.jpg",
    alt: "AVORRIA Mercedes-Benz Sprinter L3H2 mobile cycle workshop at sunrise with illuminated interior tool bay and mountain bike mounted on precision workstand",
    category: "workshop",
    status: "commissioned",
    license: "Avorria Master Brand Reference Asset",
    notes: "Hero & mobile workshop feature asset showing open L3H2 engineering bay.",
  },
  "van-mountains": {
    id: "van-mountains",
    src: "/images/avorria-van-mountains.jpg",
    alt: "AVORRIA Performance Engineering Sprinter L3H2 mobile workshop stationed on an upland gritstone track",
    category: "workshop",
    status: "commissioned",
    license: "Avorria Master Brand Reference Asset",
    notes: "Atmospheric field coverage and conversion banner asset.",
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
  "service-brakes": {
    id: "service-brakes",
    src: "/images/service-brakes.jpg",
    alt: "Technician bleeding a flat-mount hydraulic disc brake calliper inside the mobile workshop",
    category: "service",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Hydraulic brake bleeding and calliper servicing.",
  },
  "service-wheelbuilding": {
    id: "service-wheelbuilding",
    src: "/images/service-wheelbuilding.jpg",
    alt: "Carbon bicycle wheel mounted in a precision truing stand with spoke tension meter",
    category: "service",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Wheel truing, spoke tensioning and bearing care.",
  },
  "service-ebike": {
    id: "service-ebike",
    src: "/images/service-ebike.jpg",
    alt: "Matte charcoal e-bike mounted on heavy-duty stand inside mobile workshop van",
    category: "performance",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "E-bike mechanical servicing and torque verification.",
  },
  "events-community": {
    id: "events-community",
    src: "/images/events-community.jpg",
    alt: "Road and gravel cyclists gathered at dawn beside support van on a misty Peak District moorland road",
    category: "events",
    status: "provisional-generated",
    license: "Avorria Provisional Editorial Asset (Generated)",
    notes: "Cycling club, sportive and community event support.",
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
  return ASSET_REGISTER[id] ?? ASSET_REGISTER["workshop-sunrise"];
}
