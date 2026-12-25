import { CALL_OUT_NOTE, formatGBP } from "@/data/services";

/** Change this date whenever the booking terms change. Each booking stores the version it accepted. */
export const TERMS_VERSION = "2026-12-25";

/** Flat, and well under the smallest visit, so it stays an estimate of our loss and not a penalty. */
export const LATE_FEE_PENCE = 2000;
const fee = formatGBP(LATE_FEE_PENCE);

export const CANCEL_SHORT = `Free to cancel or move with 24 hours' notice. After that it can cost ${fee}.`;

/** The terms people most need before they book. Shown in the booking form, not just linked. */
export const KEY_TERMS: Array<{ title: string; body: string }> = [
  { title: "Booking", body: "This is a request. It's booked once we confirm the day and time with you." },
  { title: "Paying", body: "Nothing until the work is done. Then pay by card, or with a gift card, on your visit page." },
  { title: "Price", body: "The total covers labour, call-out and travel. Parts are extra, and only fitted if you agree." },
  { title: "Changing or cancelling", body: `Free with 24 hours' notice. After that, or if we can't get to the bike when we arrive, it's ${fee}. We won't charge it if we fill the slot.` },
  { title: "Your 14 days", body: "You can cancel for any reason, with no late fee, for 14 days after we confirm. If work has started, you pay for what's done." },
];

export const TERMS_SECTIONS: Array<{ id: string; title: string; body: string[] }> = [
  { id: "booking", title: "Booking", body: ["You send a request with a day and time. The visit is booked, and we have a contract, once we confirm the day and time with you. Some areas have a travel charge or a smallest booking, shown before you send the request."] },
  { id: "call-out", title: "Call-out charge", body: [`${CALL_OUT_NOTE} It's one charge per visit, however many bikes, and it's in the total you see before you send the request. Any travel charge for your area is separate.`, "On a Street Day there's no call-out or travel charge. That's a day when we already have a confirmed visit in your part of the postcode, there's still room, and it isn't your own visit. If a neighbour then joins your day and we confirm them, we take your call-out charge off too. Once we've taken a charge off, it stays off, even if someone else cancels."] },
  {
    id: "cancelling",
    title: "Changing or cancelling",
    body: [
      "Change or cancel for free with at least 24 hours' notice.",
      `With less notice, or if we arrive and can't get to you or the bike, we charge ${fee}. That goes towards the travel and the time we'd set aside. It's one fee per visit, and we won't charge it if we fill the slot.`,
      "If we have to cancel or move your visit, you pay nothing.",
    ],
  },
  {
    id: "14-days",
    title: "Your 14-day right to cancel",
    body: [
      "If you're booking for yourself, not a business, you can cancel for any reason within 14 days of the day we confirm your booking. The late fee doesn't apply to cancelling in that time, even at short notice.",
      "Most visits happen inside those 14 days, so when you book we ask you to agree that we can start. If you cancel after we've started, you pay for the work done so far. Once the work is finished, the right to cancel ends.",
      "To cancel, tell us clearly before the 14 days are up. Reply to your booking email or use the contact page. You can use this wording, but you don't have to: \"I want to cancel my booking. Reference, name, address and date.\"",
    ],
  },
  { id: "payment", title: "Payment", body: ["We don't take payment or a deposit when you book. You pay once the work is done: by card or gift card on your visit page, or to your technician. Card payments online are handled by Stripe. Businesses with an agreed account pay by invoice.", "If you owe a late fee, you can pay that on your visit page too.", "If a custom build or a special parts order needs a deposit, we'll tell you the amount and terms before you pay."] },
  {
    id: "no-need-to-be-home",
    title: "If you won't be there",
    body: [
      "You can ask us to collect the bike from a shed, a garage, a reception or somewhere like that. You're telling us that we may go there and take the bike, and that whoever has it knows we're coming.",
      "We photograph the bike when we find it and again when we put it back, and the photos go on your visit page. We leave it where we found it, locked the same way.",
      "Please stay reachable by phone. If a part needs a yes and we can't get one, we finish what we can and leave that part out. If we can't get to the bike, it's treated as a late cancellation.",
    ],
  },
  { id: "parts", title: "Parts and extra work", body: ["We tell you the price of any part or extra work first, and only go ahead if you agree."] },
  { id: "guarantee", title: "Our guarantee", body: ["We guarantee our work for 30 days. That doesn't cover normal wear, crash damage, misuse or work done by someone else. Parts carry their maker's warranty. None of this affects your legal rights."] },
  { id: "your-bike", title: "Your bike", body: ["We're responsible for the bike while we're working on it. If we find a cracked frame, a seized part or anything else already damaged, we'll show you before we start."] },
  { id: "e-bikes", title: "E-bike batteries", body: ["We check mounts, connectors and mechanical parts. We don't open, modify or repair batteries, and we can't work on or carry one that's damaged or swollen."] },
  {
    id: "gift-cards",
    title: "Gift cards",
    body: [
      "A gift card holds money that can be used on any visit: labour, parts, call-out and travel. It can be used for 24 months from the day it's bought, and anything left stays on the card until then. It can't be swapped for cash, or used to buy another gift card.",
      "If you bought it, you can cancel within 14 days for a full refund, as long as none of it has been used. Reply to the gift card email or use the contact page.",
      "Whoever has the code can use it, so treat it like cash. If it's lost or stolen, tell us and we'll stop it and move what's left to a new one.",
      "A gift card doesn't book a visit. The usual booking terms apply, including the areas we cover.",
    ],
  },
  { id: "care", title: "Avorria Care", body: ["Care isn't on sale yet. Joining the list costs nothing and doesn't commit you to a plan. We'll show you the full Care terms, including the 12-month term and how to cancel, before you're asked to pay."] },
];
