export const PHOTO_LABELS = ["Before", "Found", "After"] as const;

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
