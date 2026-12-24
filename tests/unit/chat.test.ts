import { describe, expect, it, vi } from "vitest";
import { assistantReply, runTool } from "@/lib/chat/assistant";
import { findAnswer, guideReply, readDate } from "@/lib/chat/guide";
import { draftProblem, findOffers, quoteDraft } from "@/lib/chat/quote";
import { redact } from "@/lib/chat/redact";
import { EMPTY_DRAFT, type ChatDraft, type ChatReply } from "@/lib/chat/types";
import { DEFAULT_SETTINGS } from "@/lib/control/settings";

const today = "2026-12-23";
const availability = { paused: false, pausedMessage: "Paused for now.", firstDate: "2026-12-24", sundays: false, unavailable: ["2026-12-25"] };
const ctx = { availability, upsell: true, today };

function talk(...lines: string[]) {
  let draft: ChatDraft = EMPTY_DRAFT;
  let last!: ChatReply;
  for (const line of lines) {
    last = guideReply(line, draft, ctx);
    draft = last.draft;
  }
  return last;
}

describe("guided chat", () => {
  it("takes someone from hello to a filled-in booking form", () => {
    const r = talk("Regular service", "Road bike", "S10 3AB", "no thanks", "tuesday", "morning");
    expect(r.card).toMatchObject({ kind: "booking", draft: { postcode: "S10 3AB", date: "2026-12-29", window: "morning", bikes: [{ type: "road", serviceSlug: "essential-service" }] } });
    expect(draftProblem(r.draft)).toBeNull();
  });

  it("says plainly that it's an AI when asked, by name", () => {
    for (const q of ["Are you a real person?", "am I talking to a robot", "who are you", "What's your name?"]) expect(talk(q).text).toMatch(/I'm Robin, Avorria's AI assistant, so not a person/);
    expect(talk("Can I talk to a real person").card).toEqual({ kind: "message" });
  });

  it("answers a hello or a thank you like a person would", () => {
    expect(talk("Hi there").text).toMatch(/^Hello/);
    expect(talk("Regular service", "thanks").text).toMatch(/carry on with your booking/);
    expect(talk("Regular service", "thanks", "Yes, carry on").text).toMatch(/sort of bike/);
  });

  it("understands everything in one sentence", () => {
    const r = talk("book a service for my electric bike at NG1 1AA on 8 january in the morning");
    expect(r.draft).toMatchObject({ postcode: "NG1 1AA", date: "2027-01-08", window: "morning", bikes: [{ type: "e-bike", serviceSlug: "e-bike" }] });
  });

  it("makes one offer and never repeats it after a no", () => {
    const offer = talk("Regular service", "Road bike", "S10 3AB");
    expect(offer.draft.offer).toBeTruthy();
    const after = guideReply("no", offer.draft, ctx);
    expect(after.draft.offer).toBeUndefined();
    expect(after.draft.bikes[0].serviceSlug).toBe("essential-service");
    expect(guideReply("tuesday", after.draft, ctx).draft.offer).toBeUndefined();
  });

  it("applies an offer that's accepted", () => {
    const r = talk("Regular service", "Road bike", "S10 3AB", "yes please");
    expect(r.draft.bikes[0].serviceSlug).toBe("standard-service");
  });

  it("doesn't upsell someone with a fault", () => {
    expect(talk("my brakes feel spongy", "mountain bike", "S10 3AB").draft.offer).toBeUndefined();
  });

  it("never books a visit for a dangerous battery", () => {
    const r = talk("my ebike battery is swollen");
    expect(r.text).toContain("999");
    expect(r.card).toBeUndefined();
    expect(r.draft.bikes[0].serviceSlug).toBeUndefined();
  });

  it("says so when it doesn't know, and offers a person", () => {
    expect(talk("are you insured?").card).toEqual({ kind: "message" });
    expect(talk("can I speak to a person").card).toEqual({ kind: "message" });
  });

  it("answers from the published questions", () => {
    expect(findAnswer("do you need power or water?")).toMatch(/van carries/);
    expect(findAnswer("what is the capital of France")).toBeUndefined();
  });

  it("refuses closed days, Sundays and paused bookings", () => {
    const ready = talk("Regular service", "Road bike", "S10 3AB", "no").draft;
    for (const day of ["25 december", "sunday", "today"]) expect(guideReply(day, ready, ctx).draft.date).toBeUndefined();
    const paused = guideReply("tuesday morning", ready, { ...ctx, availability: { ...availability, paused: true } });
    expect(paused.text).toContain("Paused for now.");
    expect(paused.card?.kind).toBe("message");
  });
});

describe("dates people type", () => {
  it.each([
    ["tomorrow", "2026-12-24"],
    ["12 January", "2027-01-12"],
    ["January 12th", "2027-01-12"],
    ["12/1", "2027-01-12"],
    ["Monday 28 December", "2026-12-28"],
    ["friday please", "2026-12-25"],
    ["next friday", "2027-01-01"],
  ])("%s", (text, expected) => expect(readDate(text, today)).toBe(expected));
  it("ignores text with no day in it", () => expect(readDate("my chain is 12 speed", today)).toBeUndefined());
});

describe("offers", () => {
  it("state the true difference in the total", () => {
    for (const postcode of ["S10 3AB", "DN1 1AA", "NG1 1AA"]) {
      for (const serviceSlug of ["essential-check", "essential-service", "standard-service", "complete-service"]) {
        const draft: ChatDraft = { postcode, bikes: [{ type: "road", serviceSlug, extraIds: [] }] };
        for (const o of findOffers(draft)) {
          const extra = (quoteDraft(o.draft).totalPence - quoteDraft(draft).totalPence) / 100;
          expect(o.text).toContain(`£${Number.isInteger(extra) ? extra : extra.toFixed(2)}`);
        }
      }
    }
  });
});

it("takes contact details out of text", () => {
  expect(redact("call 07700 900123 or me@example.com about S10 3AB on 2027-01-12")).toBe("call [number removed] or [email removed] about S10 3AB on 2027-01-12");
});

describe("AI chat", () => {
  const aiCtx = { settings: DEFAULT_SETTINGS, availability, today };
  const reply = (stop_reason: string, content: unknown[]) => ({ on: vi.fn(), finalMessage: async () => ({ stop_reason, content }) });
  const fake = (...turns: ReturnType<typeof reply>[]) => {
    const stream = vi.fn();
    turns.forEach((t) => stream.mockReturnValueOnce(t));
    return { client: { beta: { messages: { stream } } } as never, stream };
  };
  const booking = { postcode: "S10 3AB", bikes: [{ type: "road", service_slug: "essential-service", extra_ids: [] }], date: "2026-12-29", window: "morning" };

  it("runs the booking tool, then shows the form", async () => {
    const { client, stream } = fake(
      reply("tool_use", [{ type: "tool_use", id: "t1", name: "show_booking_form", input: booking }]),
      reply("end_turn", [{ type: "text", text: "Check it and send it." }]),
    );
    const r = await assistantReply([{ role: "user", text: "book me in" }], EMPTY_DRAFT, aiCtx, client);
    expect(r).toMatchObject({ source: "ai", text: "Check it and send it.", card: { kind: "booking" } });
    expect(stream.mock.calls[1][0].messages.at(-1).content[0]).toMatchObject({ type: "tool_result", tool_use_id: "t1" });
  });

  it("offers a person when the model declines", async () => {
    const { client } = fake(reply("refusal", []));
    expect((await assistantReply([{ role: "user", text: "x" }], EMPTY_DRAFT, aiCtx, client)).card?.kind).toBe("message");
  });

  it("throws on a cut-off reply, so the guided chat takes over", async () => {
    const { client } = fake(reply("max_tokens", [{ type: "text", text: "Half a" }]));
    await expect(assistantReply([{ role: "user", text: "x" }], EMPTY_DRAFT, aiCtx, client)).rejects.toThrow();
  });

  it("checks what the model sends before acting on it", () => {
    const run = (name: string, input: unknown) => runTool(name, input, EMPTY_DRAFT, aiCtx);
    expect(run("show_booking_form", { ...booking, date: "2026-12-27" })).toMatchObject({ error: true });
    expect(run("show_booking_form", { ...booking, bikes: [{ service_slug: "made-up", extra_ids: [] }] }).error).toBe(true);
    expect(run("show_booking_form", { postcode: "S10 3AB" }).error).toBe(true);
    expect(run("delete_everything", {}).error).toBe(true);
    expect(run("get_quote", { postcode: "S10 3AB", bikes: booking.bikes }).result).toContain("£71");
  });
});
