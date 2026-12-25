/** Arrival and Returned show how we found a bike nobody handed us, and how we left it. */
export const PHOTO_LABELS = ["Arrival", "Before", "Found", "After", "Returned"] as const;

export type Handover = "meet" | "leave" | "reception";

export const HANDOVER_LABEL: Record<Handover, string> = {
  meet: "I'll be there",
  leave: "It'll be in a shed, garage or side passage",
  reception: "It'll be at a reception or with a neighbour",
};

/** Fixed choices, so what a stranger types never shows on the public scan page. */
export const FAULT_KINDS = {
  brakes: "Brakes",
  wheels: "Wheels or tyres",
  gears: "Gears or chain",
  steering: "Steering, frame or forks",
  lights: "Lights",
  electric: "Motor or battery",
  other: "Something else",
} as const;

export type FaultKind = keyof typeof FAULT_KINDS;

export const MAX_JPEG_CHARS = 700_000;

/** A real JPEG, small enough to store. The phone shrinks it first. */
export const isJpeg = (v: unknown): v is string =>
  typeof v === "string" && v.length <= MAX_JPEG_CHARS && /^[A-Za-z0-9+/]+=*$/.test(v) && /^\/9j\//.test(v);
