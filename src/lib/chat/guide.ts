import { FAQS } from "@/data/faqs";
import { formatGBP, getPublishedServices, getServiceBySlug, priceLabel } from "@/data/services";
import { triageNow } from "@/lib/ai/triage";
import { lookupPostcodeArea, normalisePostcode } from "@/lib/booking-calculator";
import { addDays, type Availability } from "@/lib/control/settings";
import { describePrice, draftProblem, findOffers } from "@/lib/chat/quote";
import { BIKE_LABEL, EMPTY_DRAFT, type ChatDraft, type ChatReply } from "@/lib/chat/types";
import { dayProblem, niceDate, WINDOW_LABEL } from "@/lib/dates";
import type { BicycleType } from "@/types/domain";

/**
 * The chat without AI. It picks out what it recognises, answers from our own FAQs,
 * then asks for the next thing it needs until there's enough to book.
 */

const YES = /^\s*(yes|yeah|yep|yup|sure|ok(ay)?|please|go on|add (it|one)|do it|sounds good|great)\b/i;
const NO = /^\s*(no|nope|nah|not (now|today|this time)|keep it|leave it|just (the|that|this)|no thanks)\b/i;
const PERSON = /\b(human|person|someone|somebody|speak to|talk to|call me|ring me|phone (me|you)|complain|complaint)\b/i;
const PRICE = /\b(how much|price|prices|cost|costs|charge|quote)\b/i;
const QUESTION = /\?\s*$|^\s*(do|does|can|could|is|are|what|when|where|which|who|how|why|will|would|should)\b/i;
const FAULT = /\b(crack|creak|knock|grind|skip|slip|squeal|squeak|wobbl|buckle|leak|bent|crash|loose|stiff|rub|spong|snap|broke|broken|won'?t|doesn'?t|not working|noise|clunk|puncture|flat|smok|swollen|swelling|burning|hot battery|battery)/i;
const WHO = /\b(are you|is this|am i (talking|speaking|chatting) (to|with))\b.*\b(real|human|person|robot|bot|ai|automated)\b|\b(who are you|what('?s| is) your name)\b/i;
const HELLO = /^\s*(hi|hiya|hello|hey|morning|good (morning|afternoon|evening)|alright)( there)?( [a-z]+)?\s*[.!]*\s*$/i;
const THANKS = /^\s*(thanks|thank you|cheers|ta|brilliant|perfect|lovely|nice one)( (so|very) much| a lot| [a-z]+)?\s*[.!]*\s*$/i;
const RESET = /\b(start again|start over|reset)\b/i;

const TYPES: Array<[RegExp, BicycleType]> = [
  [/\be-?\s?bike|\belectric\b/i, "e-bike"],
  [/\bcargo\b/i, "cargo-utility"],
  [/\bgravel|cyclo-?cross|\bcx\b/i, "gravel"],
  [/\bmountain|\bmtb\b|full suss|hardtail|enduro|downhill/i, "mountain"],
  [/\btime[- ]trial|\btt\b|triathlon/i, "time-trial"],
  [/\bhybrid|commut/i, "hybrid-commuter"],
  [/\broad (bike|cycle)|\bracer\b|^\s*road\s*$/i, "road"],
];

const SERVICES: Array<[RegExp, string]> = [
  [/performance overhaul|\boverhaul|full strip/i, "performance-overhaul"],
  [/complete service|full service/i, "complete-service"],
  [/standard service/i, "standard-service"],
  [/essential service|basic service|\bservic(e|ed|ing)\b/i, "essential-service"],
  [/essential check|safety check|\bcheck(ed)? over\b|check-?up|\bm\.?o\.?t\b/i, "essential-check"],
  [/bike fit|\bfitting\b|set-?up (day|session)|position/i, "bike-setup"],
  [/custom build|frame-?up|build (up )?(a|my) frame/i, "custom-builds"],
  [/new bike|boxed|assembl|bike build/i, "bike-assembly"],
  [/\bbleed/i, "brake-bleeding"],
  [/\bsuspension|\bfork\b|\bshock\b/i, "suspension"],
  [/tubeless|wheel tru|true (my |a )?wheel/i, "wheel-and-bearing"],
  [/drivetrain|\bgears?\b/i, "drivetrain"],
];

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads "tomorrow", "next Friday", "12 January", "12/1" and "2027-01-12" as a date from today. */
export function readDate(text: string, today: string): string | undefined {
  const t = text.toLowerCase();
  const iso = t.match(/\b(20\d\d-\d\d-\d\d)\b/);
  if (iso) return iso[1];
  if (/\btoday\b/.test(t)) return today;
  if (/\btomorrow\b/.test(t)) return addDays(today, 1);
  const year = Number(today.slice(0, 4));
  const build = (d: number, m: number) => {
    if (d < 1 || d > 31 || m < 1 || m > 12) return undefined;
    const make = (y: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return make(year) < today ? make(year + 1) : make(year);
  };
  const month = MONTHS.join("|");
  const dm = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${month})[a-z]*\\b`));
  if (dm) return build(Number(dm[1]), MONTHS.indexOf(dm[2]) + 1);
  const md = t.match(new RegExp(`\\b(${month})[a-z]*\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`));
  if (md) return build(Number(md[2]), MONTHS.indexOf(md[1]) + 1);
  const slash = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/);
  if (slash) return build(Number(slash[1]), Number(slash[2]));
  const day = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(t));
  if (day < 0) return undefined;
  const from = new Date(`${today}T12:00:00Z`).getUTCDay();
  const gap = (day - from + 7) % 7 || 7;
  return addDays(today, gap + (/\bnext\b/.test(t) && gap < 3 ? 7 : 0));
}

const COMMON = new Set("a an the is are do does did you your i my me we us our it to of for in on at and or if can could will would what when where which who how why have has be with".split(" "));
const words = (s: string) => s.toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !COMMON.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, "")) ?? [];

/** The FAQ whose question shares most with what was asked, if it's a clear match. */
export function findAnswer(text: string): string | undefined {
  const asked = new Set(words(text));
  if (!asked.size) return undefined;
  let best: { score: number; a: string } | undefined;
  for (const f of FAQS) {
    const inQuestion = new Set(words(f.q));
    const inAnswer = new Set(words(f.a));
    let score = 0;
    for (const w of asked) score += inQuestion.has(w) ? 2 : inAnswer.has(w) ? 0.75 : 0;
    if (!best || score > best.score) best = { score, a: f.a };
  }
  return best && best.score >= 2 ? best.a : undefined;
}

function nextDays(a: Availability): string[] {
  const out: string[] = [];
  for (let i = 0; i < 21 && out.length < 3; i++) {
    const d = addDays(a.firstDate, i);
    if (!dayProblem(d, a)) out.push(d);
  }
  return out;
}

export function guideReply(
  text: string,
  before: ChatDraft,
  { availability, upsell, today, name = "Robin" }: { availability: Availability; upsell: boolean; today: string; name?: string },
): ChatReply {
  let draft: ChatDraft = { ...before, bikes: before.bikes.length ? before.bikes.map((b) => ({ ...b, extraIds: [...b.extraIds] })) : [{ extraIds: [] }] };
  const say = (reply: string, suggestions: string[] = [], card?: ChatReply["card"]): ChatReply => ({ text: reply, draft, suggestions, card, source: "guide" });
  const lead: string[] = [];

  if (RESET.test(text)) {
    draft = structuredClone(EMPTY_DRAFT);
    return say("No problem, clean slate. What does the bike need?", ["Regular service", "Something's wrong", "Safety check"]);
  }
  if (WHO.test(text)) return say(`I'm ${name}, Avorria's AI assistant, so not a person.\n\nI can price a visit and get it booked, or pass you to someone on the team. Which would help?`, ["Regular service", "Something's wrong", "Talk to a person"]);
  const underway = Boolean(draft.bikes[0].serviceSlug);
  if (HELLO.test(text) && !underway && !/^\s*morning\s*$/i.test(text)) return say("Hello, good to hear from you.\n\nWhat's the bike up to?", ["Regular service", "Something's wrong", "Safety check"]);
  if (THANKS.test(text) && !draft.offer) return say(underway ? "You're welcome. Shall we carry on with your booking?" : "You're welcome. I'm here if anything else comes up.", underway ? ["Yes, carry on", "Talk to a person"] : []);
  if (PERSON.test(text)) return say("Of course. Leave a message here and someone on the team will reply by email.", [], { kind: "message" });

  // An offer on the table is answered before anything else.
  if (draft.offer) {
    const offer = findOffers(draft).find((o) => o.id === draft.offer);
    const { offer: _open, ...rest } = draft;
    void _open;
    if (offer && YES.test(text)) {
      draft = { ...offer.draft, offered: true, offer: undefined };
      lead.push(`Added. That's now ${describePrice(draft)}.`);
    } else {
      draft = rest;
      if (NO.test(text)) lead.push("No problem, we'll keep it as it is.");
    }
  }

  const postcode = text.match(/\b([a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2})\b/i);
  const hadPostcode = draft.postcode;
  if (postcode) draft.postcode = normalisePostcode(postcode[1]);

  const type = TYPES.find(([r]) => r.test(text))?.[1];
  if (type) draft.bikes[0].type = type;

  const fault = FAULT.test(text);
  if (fault) {
    const found = triageNow({ description: text, bikeType: draft.bikes[0].type });
    if (!found.bookable) {
      draft.bikes[0].serviceSlug = undefined;
      return say(found.summary, ["Talk to a person"]);
    }
    draft.note = text.slice(0, 400);
    draft.bikes[0] = { ...draft.bikes[0], serviceSlug: found.service.slug, extraIds: [] };
    draft.offered = true; // Someone with a fault wants it fixed, not a bigger service.
    if (found.rideStatus === "stop") lead.push("That doesn't sound right, so please don't ride it until it's been looked at.");
    else lead.push("That sounds annoying. Let's get it sorted.");
    if (found.causes[0]) lead.push(`The usual cause is this: ${found.causes[0].cause.charAt(0).toLowerCase()}${found.causes[0].cause.slice(1)}.`);
    lead.push(`I'd start with the ${found.service.name} (${priceLabel(getServiceBySlug(found.service.slug)!).toLowerCase()} labour). ${found.service.reason}`);
  } else {
    const slug = SERVICES.find(([r]) => r.test(text))?.[1];
    const isPlainQuestion = QUESTION.test(text) && !PRICE.test(text) && !/\bbook/i.test(text);
    if (slug && !isPlainQuestion) {
      const changed = draft.bikes[0].serviceSlug !== slug;
      const eBike = draft.bikes[0].type === "e-bike" && slug.endsWith("-service");
      const service = getServiceBySlug(eBike ? "e-bike" : slug)!;
      draft.bikes[0] = { ...draft.bikes[0], serviceSlug: service.slug, extraIds: changed ? [] : draft.bikes[0].extraIds };
      if (changed) lead.push(`The ${service.name} is ${priceLabel(service).toLowerCase()} labour and takes about ${service.estimatedDurationMinutes} minutes. ${service.shortTagline}`);
    } else if (!draft.offer && !postcode && !type && (QUESTION.test(text) || PRICE.test(text))) {
      if (PRICE.test(text) && !/call-?out|part|travel/i.test(text)) {
        lead.push(
          `Labour starts at ${formatGBP(getServiceBySlug("essential-check")!.pricePence)} for a check. The Essential Service is ${formatGBP(getServiceBySlug("essential-service")!.pricePence)} and the Standard Service is ${formatGBP(getServiceBySlug("standard-service")!.pricePence)}. Parts are extra, and you approve them first.`,
        );
      } else {
        const answer = findAnswer(text);
        if (!answer) return say("I'd only be guessing at that one, and I'd rather not. Leave a message and someone on the team will answer, or tell me what the bike needs and I'll price it.", ["Regular service", "Something's wrong"], { kind: "message" });
        lead.push(answer);
      }
    }
  }

  // An e-bike has its own service, so move across rather than saying no later.
  const first = draft.bikes[0];
  const chosen = getServiceBySlug(first.serviceSlug ?? "");
  if (chosen && first.type && !chosen.eligibleBicycleTypes.includes(first.type)) {
    const swap = getPublishedServices().find((s) => s.slug === (first.type === "e-bike" ? "e-bike" : "essential-check"))!;
    draft.bikes[0] = { ...first, serviceSlug: swap.slug, extraIds: [] };
    lead.push(`For that kind of bike it's the ${swap.name}, ${priceLabel(swap).toLowerCase()} labour.`);
  }

  if (draft.postcode && draft.postcode !== hadPostcode) lead.push(lookupPostcodeArea(draft.postcode).message);

  const date = readDate(text, today);
  if (date) {
    const problem = dayProblem(date, availability);
    if (problem) {
      draft.date = undefined;
      lead.push(problem);
    } else draft.date = date;
  }
  if (/\bmorning\b/i.test(text)) draft.window = "morning";
  else if (/\b(midday|lunch|noon)\b/i.test(text)) draft.window = "midday";
  else if (/\bafternoon\b/i.test(text)) draft.window = "afternoon";

  const ask = (question: string, suggestions: string[] = [], card?: ChatReply["card"]) => say([...lead, question].join("\n\n"), suggestions, card);

  if (availability.paused) return ask(availability.pausedMessage, [], { kind: "message" });
  if (!draft.bikes[0].serviceSlug) {
    if (/something'?s wrong/i.test(text)) return ask("Tell me what it's doing. What do you hear or feel, and when?", ["Gears are skipping", "Brakes feel spongy", "It creaks when I pedal"]);
    return ask("What does the bike need?", ["Regular service", "Something's wrong", "Safety check"]);
  }
  if (!draft.bikes[0].type) return ask("What sort of bike is it?", ["Road bike", "Gravel", "Mountain", "E-bike", "Hybrid"]);
  if (!draft.postcode) return ask("Whereabouts are you? Give me the postcode where the bike is and I'll work out the full price.");

  const problem = draftProblem(draft);
  if (problem) {
    const fix = findOffers(draft).find((o) => !draftProblem(o.draft));
    if (fix && upsell) {
      draft.offer = fix.id;
      return ask(`${problem} ${fix.text}`, ["Yes please", "No thanks"]);
    }
    return ask(`${problem} Pick a bigger service, or leave a message and we'll see what we can do.`, ["Standard service", "Talk to a person"]);
  }

  if (upsell && !draft.offered) {
    const offer = findOffers(draft)[0];
    draft.offered = true;
    if (offer) {
      draft.offer = offer.id;
      return ask(`That comes to ${describePrice(draft)}. ${offer.text}`, ["Yes please", "No thanks"]);
    }
  }

  if (!draft.date) {
    const free = draft.freeDays ?? [];
    const near = free.length ? `We're already near you on ${free.map((d) => niceDate(d)).join(" and ")}, so there's no call-out or travel charge ${free.length > 1 ? "on those days" : "that day"}. ` : "";
    return ask(`${lead.some((l) => l.includes("before any parts")) ? "" : `That comes to ${describePrice(draft)}. `}${near}Which day suits you?`, [...new Set([...free, ...nextDays(availability)])].slice(0, 3).map((d) => niceDate(d)));
  }
  if (!draft.window) return ask(`${niceDate(draft.date)} works. Morning, midday or afternoon?`, ["Morning", "Midday", "Afternoon"]);

  return ask(
    `Here's your visit: ${draft.bikes.map((b) => `${getServiceBySlug(b.serviceSlug!)!.name} (${BIKE_LABEL[b.type!].toLowerCase()})`).join(" and ")}, ${niceDate(draft.date)}, ${WINDOW_LABEL[draft.window].toLowerCase()}. It's ${describePrice(draft)}. Pop your details in below and send it over.`,
    [],
    { kind: "booking", draft: { ...draft } },
  );
}
