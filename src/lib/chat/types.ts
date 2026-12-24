import type { BicycleType } from "@/types/domain";

export interface ChatBike {
  type?: BicycleType;
  serviceSlug?: string;
  extraIds: string[];
}

/** What we know so far. Never holds a name, email, phone number or address. */
export interface ChatDraft {
  bikes: ChatBike[];
  postcode?: string;
  date?: string;
  window?: "morning" | "midday" | "afternoon";
  note?: string;
  /** An offer waiting for a yes or no. */
  offer?: string;
  /** Set once an offer has been made, so nobody is asked twice. */
  offered?: boolean;
  /** Days we're already near this postcode, so there's no call-out. Set by the server on every message. */
  freeDays?: string[];
}

export type ChatCard = { kind: "booking"; draft: ChatDraft } | { kind: "message" };

export interface ChatReply {
  text: string;
  draft: ChatDraft;
  card?: ChatCard;
  suggestions: string[];
  source: "ai" | "guide";
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export const EMPTY_DRAFT: ChatDraft = { bikes: [{ extraIds: [] }] };

export const BIKE_LABEL: Record<BicycleType, string> = {
  road: "Road",
  gravel: "Gravel",
  mountain: "Mountain",
  "e-bike": "E-bike",
  "hybrid-commuter": "Hybrid or commuter",
  "time-trial": "Time trial",
  "cargo-utility": "Cargo",
};
