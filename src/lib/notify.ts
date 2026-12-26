import { promises as fs } from "fs";
import path from "path";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { TERMS_SECTIONS } from "@/data/terms";
import { chargeableExtras } from "@/lib/booking-calculator";
import { WINDOW_LABEL } from "@/lib/dates";
import { amountDue, howPaid, unattended } from "@/lib/control/jobs";
import type { Gift } from "@/lib/control/gifts";
import { isStripeConfigured } from "@/lib/stripe";
import { SITE_URL } from "@/lib/site";
import { BIKE_LABEL } from "@/lib/chat/types";
import type { Offer } from "@/lib/control/offers";
import type { Fault } from "@/lib/control/fleet";
import { FAULT_KINDS, HANDOVER_LABEL } from "@/lib/control/labels";
import type { Job } from "@/lib/control/jobs";
import { totals, type Invoice, type Quote } from "@/lib/control/money";
import type { Order } from "@/lib/control/office";
import { isDemoMode } from "@/lib/runtime-mode";
import type { BookingRecord, CommercialEnquiryInput } from "@/types/domain";

/**
 * Email alerts for customer requests. Call these only after saveIntake() succeeds: the database
 * is the record, email is the nudge. Nothing here throws, so a mail fault never loses a booking.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  lines: string[];
  rows?: Array<[string, string]>;
  replyTo?: string;
}

export interface NotifyResult {
  ownerAlerted: boolean;
  customerEmailed: boolean;
}

const OUTBOX = path.join(process.cwd(), "data", "runtime", "outbox.json");
const TIMEOUT_MS = 4000;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const oneLine = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 150);

function toText({ lines, rows = [] }: EmailMessage) {
  return [...lines.slice(0, 1), ...rows.map(([k, v]) => `${k}: ${v}`), ...lines.slice(1)].join("\n\n");
}

function toHtml({ lines, rows = [] }: EmailMessage) {
  const p = (t: string) => `<p style="margin:0 0 16px">${escapeHtml(t).replace(/\n/g, "<br>")}</p>`;
  const table = rows.length
    ? `<table role="presentation" style="border-collapse:collapse;width:100%;margin:0 0 20px">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:10px 16px 10px 0;border-top:1px solid #d9d9d4;color:#5c5f60;vertical-align:top;width:32%">${escapeHtml(k)}</td><td style="padding:10px 0;border-top:1px solid #d9d9d4;vertical-align:top">${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  return `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f2f2f0;color:#1b1d1e;font:16px/1.5 Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;padding:32px 24px"><p style="margin:0 0 24px;font-weight:bold;letter-spacing:3px">AVORRIA PERFORMANCE</p>${p(lines[0])}${table}${lines.slice(1).map(p).join("")}</div></body></html>`;
}

async function send(message: EmailMessage, idempotencyKey: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    console.error("Email not sent: RESEND_API_KEY or EMAIL_FROM is missing", { idempotencyKey });
    return false;
  }
  const body = JSON.stringify({
    from,
    to: [message.to],
    subject: oneLine(message.subject),
    html: toHtml(message),
    text: toText(message),
    ...(message.replyTo ? { reply_to: message.replyTo } : {}),
  });
  // One retry. The idempotency key stops the retry from sending a second copy.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) return true;
      console.error("Email rejected", { idempotencyKey, status: res.status });
      if (res.status < 500 && res.status !== 429) return false;
    } catch {
      console.error("Email service unreachable", { idempotencyKey });
    }
  }
  return false;
}

/** Local demo builds never send real mail. They keep a copy to look at instead. */
async function keepCopy(messages: EmailMessage[]) {
  try {
    await fs.mkdir(path.dirname(OUTBOX), { recursive: true });
    const rows = JSON.parse(await fs.readFile(OUTBOX, "utf8").catch(() => "[]"));
    for (const m of messages) {
      rows.push({ to: m.to, replyTo: m.replyTo, subject: oneLine(m.subject), text: toText(m), html: toHtml(m) });
    }
    await fs.writeFile(OUTBOX, JSON.stringify(rows.slice(-50), null, 2), "utf8");
  } catch {
    // The outbox is only a preview.
  }
}

async function sendToOwner(message: Omit<EmailMessage, "to">, key: string): Promise<boolean> {
  const to = process.env.BOOKINGS_ALERT_EMAIL;
  if (isDemoMode()) {
    await keepCopy([{ ...message, to: to || "owner" }]);
    return false;
  }
  if (!to) {
    console.error("Owner not alerted: BOOKINGS_ALERT_EMAIL is missing", { key });
    return false;
  }
  return send({ ...message, to }, key);
}

async function sendToCustomer(message: EmailMessage, key: string): Promise<boolean> {
  if (isDemoMode()) {
    await keepCopy([message]);
    return false;
  }
  return send({ ...message, replyTo: process.env.BOOKINGS_ALERT_EMAIL }, key);
}

async function deliver(reference: string, owner: Omit<EmailMessage, "to">, customer: EmailMessage): Promise<NotifyResult> {
  if (isDemoMode()) {
    await keepCopy([{ ...owner, to: process.env.BOOKINGS_ALERT_EMAIL || "owner" }, customer]);
    return { ownerAlerted: false, customerEmailed: false };
  }
  const [ownerAlerted, customerEmailed] = await Promise.all([
    sendToOwner(owner, `owner/${reference}`),
    sendToCustomer(customer, `customer/${reference}`),
  ]);
  return { ownerAlerted, customerEmailed };
}

function formatDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? null
    : date
        .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        .replace(",", "");
}

const CANCELLING_TERMS = TERMS_SECTIONS.filter((t) => t.id === "cancelling" || t.id === "14-days").map((t) => `${t.title}\n${t.body.join("\n")}`);

/*
 * Customer emails repeat only values we control (service names, dates, prices, reference), never the
 * free text someone typed. Otherwise the forms could be used to send strangers a message from us.
 */

export function notifyBooking(record: BookingRecord, visitUrl?: string, confirmed = false) {
  const b = record.payload;
  const parsedDate = formatDate(b.preferredDate);
  const date = parsedDate ?? b.preferredDate;
  const time = b.preferredTime ? `Arriving about ${b.preferredTime}` : (WINDOW_LABEL[b.preferredWindow] ?? b.preferredWindow);
  const service = (slug: string) => getServiceBySlug(slug)?.name ?? slug;
  const extras = (slug: string, ids: string[]) => {
    const item = getServiceBySlug(slug);
    return item ? chargeableExtras(item, ids).map((e) => e.name).join(", ") : ids.join(", ");
  };
  const shelf = b.shelf ?? [];
  const priceRows: Array<[string, string]> = [
    ["Labour", formatGBP(record.estimatedSubtotalPence)],
    ...(record.callOutPence > 0 ? [["Call-out", formatGBP(record.callOutPence)] as [string, string]] : []),
    ...(record.travelFeePence > 0 ? [["Travel", formatGBP(record.travelFeePence)] as [string, string]] : []),
    ...(shelf.length ? [["Van shop", shelf.map((s) => `${s.name}, ${formatGBP(s.pence)}`).join("\n")] as [string, string]] : []),
    [shelf.length ? "Total before fitted parts" : "Total before parts", formatGBP(record.estimatedTotalPence + shelf.reduce((n, s) => n + s.pence, 0))],
  ];

  return deliver(
    record.reference,
    {
      subject: `New booking${confirmed ? "" : " request"}: ${b.postcode}, ${date} (${record.reference})`,
      replyTo: b.customerEmail,
      lines: [
        confirmed ? "New booking, confirmed automatically and in the diary. Replying to this email goes to the customer." : "New booking request. Confirm the day and time with the customer: replying to this email goes to them.",
        `Open it: ${SITE_URL}/admin/jobs/${record.reference}`,
      ],
      rows: [
        ["Reference", record.reference],
        ["Wanted", `${date}\n${time}`],
        ["Name", b.customerName],
        ["Phone", b.customerPhone],
        ["Email", b.customerEmail],
        ["Where", `${b.addressLine}\n${b.postcode} (${record.areaName}, ${b.serviceLocation})`],
        ...(b.handover && b.handover !== "meet" ? [["Nobody there", `${HANDOVER_LABEL[b.handover]}\n${b.handoverNote ?? ""}`] as [string, string]] : []),
        ...b.bikes.map(
          (bike, i): [string, string] => [
            b.bikes.length > 1 ? `Bike ${i + 1}` : "Bike",
            [`${bike.makeAndModel} (${bike.bicycleType})`, service(bike.serviceSlug), bike.extraIds?.length ? `Extras: ${extras(bike.serviceSlug, bike.extraIds)}` : ""]
              .filter(Boolean)
              .join("\n"),
          ],
        ),
        ...priceRows,
        ...(b.additionalNotes ? [["Notes", b.additionalNotes] as [string, string]] : []),
      ],
    },
    {
      to: b.customerEmail,
      subject: confirmed ? `Your booking and terms (${record.reference})` : `We've got your booking request (${record.reference})`,
      lines: [
        confirmed ? "Thanks, your visit is booked. We've sent the details in a separate email." : "Thanks, we've got your request. Your visit isn't booked until we confirm the day and time by email or phone.",
        "Nothing has been charged. Parts are extra, and we don't fit any without your yes.",
        ...CANCELLING_TERMS,
        "You agreed to our booking terms and asked us to start work inside the 14 days if your visit falls in them. The full terms are on the Booking terms page of our website.",
        visitUrl
          ? `See your visit, or ask to change or cancel it, here:\n${visitUrl}\nThe link is private to you, so please don't share it.`
          : "Need to change or cancel? Reply to this email.",
        "If you didn't ask for this, please ignore it.",
      ],
      rows: [
        ["Reference", record.reference],
        ["You asked for", `${parsedDate ?? "The day you chose"}\n${time}`],
        ["Service", b.bikes.map((bike) => [service(bike.serviceSlug), extras(bike.serviceSlug, bike.extraIds ?? [])].filter(Boolean).join(": ")).join("\n")],
        ...priceRows,
      ],
    },
  );
}

function acknowledgement(to: string, reference: string, first: string): EmailMessage {
  return {
    to,
    subject: `${first} (${reference})`,
    lines: [`${first}.`, "Want to add something? Reply to this email.", "If you didn't ask for this, please ignore it."],
    rows: [["Reference", reference]],
  };
}

export function notifyMessage(reference: string, m: { name: string; email: string; message: string }) {
  return deliver(
    reference,
    {
      subject: `New message from ${m.name} (${reference})`,
      replyTo: m.email,
      lines: ["New message from the website. Replying to this email goes to them."],
      rows: [["Name", m.name], ["Email", m.email], ["Message", m.message]],
    },
    acknowledgement(m.email, reference, "Thanks, we've got your message and will reply by email"),
  );
}

export function notifyBusinessEnquiry(reference: string, e: CommercialEnquiryInput) {
  return deliver(
    reference,
    {
      subject: `New business enquiry: ${e.organisationName} (${reference})`,
      replyTo: e.contactEmail,
      lines: ["New business enquiry. Replying to this email goes to them."],
      rows: [
        ["Organisation", e.organisationName],
        ["Type", e.audienceType],
        ["Name", e.contactName],
        ["Phone", e.contactPhone],
        ["Email", e.contactEmail],
        ["Bikes", `${e.fleetSize}\n${e.bicycleTypes}`],
        ["Where", e.locations],
        ["Needs", e.requirements],
      ],
    },
    acknowledgement(e.contactEmail, reference, "Thanks, we've got your enquiry and will come back to you with a price"),
  );
}

export function notifyCareInterest(
  reference: string,
  c: { name: string; email: string; postcode: string; plan: string; bikes: number },
) {
  const plan = { "avorria-plus": "Care", "avorria-performance": "Care Performance" }[c.plan] ?? "Not sure yet";
  return deliver(
    reference,
    {
      subject: `New Care sign-up: ${c.postcode} (${reference})`,
      replyTo: c.email,
      lines: ["Someone joined the Care list."],
      rows: [["Name", c.name], ["Email", c.email], ["Postcode", c.postcode], ["Plan", plan], ["Bikes", String(c.bikes)]],
    },
    acknowledgement(c.email, reference, "You're on the Care list. We'll email you before Care opens in your area"),
  );
}

/** Emails about a visit after it's booked. Returns whether the customer's email was sent. */
export function notifyVisit(job: Job, event: "confirmed" | "cancelled" | "parts" | "done" | "onway", link: string): Promise<boolean> {
  const date = formatDate(job.date) ?? job.date;
  const when = job.time ? `${date}, arriving about ${job.time}` : `${date}\n${WINDOW_LABEL[job.window] ?? job.window}`;
  const asked = job.parts.filter((p) => p.status === "asked");
  const url = `${SITE_URL}${link}`;
  const due = amountDue(job);
  const pay = isStripeConfigured() || isDemoMode();
  const copy = {
    confirmed: {
      subject: `Your visit is booked for ${date}`,
      lines: [
        unattended(job)
          ? "Your visit is confirmed, and you don't need to be there. Please leave us a parking space, leave the bike where you told us, and keep your phone on in case we need a yes on a part. We'll photograph the bike when we arrive and when we put it back."
          : "Your visit is confirmed. Please leave us a parking space, and be there at the start and end.",
        `See the details, or ask to change or cancel, here:\n${url}`,
        // Booked in one tap from an offer, so this is the email that has to carry the terms.
        ...(job.source === "reminder" ? CANCELLING_TERMS : []),
      ],
      rows: [["Reference", job.reference], ["When", when], ["Where", job.postcode]],
    },
    cancelled: {
      subject: `Your visit is cancelled (${job.reference})`,
      lines: [
        "Your visit has been cancelled. If that isn't what you expected, reply to this email.",
        ...(due > 0 ? [`It was cancelled with less than 24 hours' notice, so there's a late fee.${pay ? ` You can pay it here:\n${url}` : ""}`] : []),
      ],
      rows: [["Reference", job.reference], ["Was booked for", date], ...(due > 0 ? [["Late fee", formatGBP(due)] as [string, string]] : [])],
    },
    onway: {
      subject: "We're on our way",
      lines: [`Your technician has set off and should be with you in about ${job.onWay?.minutes ?? 30} minutes. Please leave us a parking space.`, `Your visit page:\n${url}`],
      rows: [["Reference", job.reference], ["Where", job.postcode]],
    },
    parts: {
      subject: asked.length > 1 ? "We need a yes or no on some parts" : "We need a yes or no on a part",
      lines: ["We've found something that needs a new part. We won't fit it without your yes.", `See why and answer here:\n${url}`],
      rows: asked.map((p) => [p.name, formatGBP(p.pence)]),
    },
    done: {
      subject: `Your bike is done (${job.reference})`,
      lines: [
        "The work is finished, and what we did and measured is in your bike's Passport.",
        ...(unattended(job) ? ["The bike is back where we found it. There's a photo on your visit page."] : []),
        due > 0 && pay ? `See it all and pay by card or gift card here:\n${url}` : `See it here:\n${url}`,
      ],
      rows: [["Reference", job.reference], ...(due > 0 ? [["To pay", formatGBP(due)] as [string, string]] : [])],
    },
  }[event] as { subject: string; lines: string[]; rows: Array<[string, string]> };
  return sendToCustomer({ to: job.customer.email, ...copy }, `visit/${job.reference}/${event}/${job.history.length}`);
}

export function notifyPaid(job: Job, pence: number) {
  const rows: Array<[string, string]> = [["Reference", job.reference], ["Paid", formatGBP(pence)]];
  return Promise.all([
    sendToCustomer({ to: job.customer.email, subject: `Thanks, you've paid (${job.reference})`, lines: ["We've got your payment, thank you.", `Your visit page has the full breakdown:\n${SITE_URL}/visit/${job.reference}.${job.visitKey}`], rows }, `paid/${job.reference}`),
    sendToOwner({ subject: `Paid: ${formatGBP(pence)}, ${job.postcode} (${job.reference})`, lines: [`${job.customer.name} has paid ${howPaid(job)}.`, `Open it: ${SITE_URL}/admin/jobs/${job.reference}`], rows }, `paid-owner/${job.reference}`),
  ]);
}

/** Money that doesn't match what was owed. A person needs to look. */
export function notifyPaymentProblem(job: Job, pence: number) {
  return sendToOwner(
    {
      subject: `Check a payment on ${job.reference}`,
      replyTo: job.customer.email,
      lines: ["A card payment came in that doesn't match what was owed on this visit. It may need a refund, which you make in Stripe.", `Open it: ${SITE_URL}/admin/jobs/${job.reference}`],
      rows: [["Came in", formatGBP(pence)], ["Recorded", howPaid(job)]],
    },
    `payment-check/${job.reference}/${job.history.length}`,
  );
}

/** Goes to whoever bought it, to pass on themselves. We never email the person it's for. */
export function notifyGift(gift: Gift, path: string) {
  return Promise.all([
    sendToCustomer(
      {
        to: gift.buyer.email,
        subject: `Your ${formatGBP(gift.pence)} Avorria gift card`,
        lines: [
          "Your gift card is ready. Open it to print it, or send them the link yourself.",
          `${SITE_URL}${path}`,
          "Anyone with the link or the code can use it, so keep them safe.",
          `If you change your mind within 14 days and none of it has been used, reply to this email and we'll refund you.`,
        ],
        rows: [["Worth", formatGBP(gift.pence)], ["Code", gift.code ?? ""], ["Use it by", formatDate(gift.until ?? "") ?? ""]],
      },
      `gift/${path.slice(-24)}`,
    ),
    sendToOwner({ subject: `Gift card sold: ${formatGBP(gift.pence)}`, replyTo: gift.buyer.email, lines: ["Someone bought a gift card.", `See them all: ${SITE_URL}/admin/gifts`], rows: [["Bought by", gift.buyer.name], ["Email", gift.buyer.email]] }, `gift-owner/${path.slice(-24)}`),
  ]);
}

/** A day, a time and a price for a bike that's due. Only sent to customers who didn't say no when they booked. */
export function notifyOffer(offer: Offer, path: string) {
  const service = getServiceBySlug(offer.serviceSlug)?.name ?? "service";
  const total = offer.labourPence + offer.callOutPence + offer.travelFeePence;
  const date = formatDate(offer.date) ?? offer.date;
  return sendToCustomer(
    {
      to: offer.customer.email,
      subject: `Your bike is due. We're nearby on ${date.replace(/ \d{4}$/, "")}`,
      lines: [
        `Your ${BIKE_LABEL[offer.bike.type].toLowerCase()} bike is due its next visit, and the van is near you on ${date} at ${offer.time}.`,
        `Say yes and it's booked:\n${SITE_URL}${path}`,
        `We're holding the time until the end of ${formatDate(offer.until) ?? offer.until}. You can pick another day from the same page.`,
        "You're getting this because you've had a visit from us. To stop service reminders, open the link and choose Stop all service reminders.",
      ],
      rows: [["Service", service], ["When", `${date}, arriving about ${offer.time}`], ["Total before parts", formatGBP(total)]],
    },
    `offer/${path.slice(-24)}`,
  );
}

export function notifyOfferTaken(job: Job) {
  return sendToOwner(
    {
      subject: `Booked from a service offer: ${job.postcode}, ${formatDate(job.date) ?? job.date} (${job.reference})`,
      replyTo: job.customer.email,
      lines: [`${job.customer.name} said yes to a service offer. It's confirmed and in the diary.`, `Open it: ${SITE_URL}/admin/jobs/${job.reference}`],
      rows: [["When", `${formatDate(job.date) ?? job.date}, ${job.time}`], ["Phone", job.customer.phone]],
    },
    `offer-taken/${job.reference}`,
  );
}

/** Sent to the bike's owner. Nothing the rider typed is repeated, because anyone with the tag can write to us. */
export function notifyFault(to: string, fault: Fault) {
  return sendToCustomer(
    {
      to,
      subject: fault.rideable ? "A fault's been reported on one of your bikes" : "One of your bikes is off the road",
      lines: [
        fault.rideable ? "A rider scanned a bike's tag and reported a fault. They said it can still be ridden." : "A rider scanned a bike's tag and reported a fault. Please make sure nobody rides it.",
        fault.jobRef ? "It's been added to that bike's next visit." : "Book it in, or close the report if you've sorted it.",
        `See the report and any photo:\n${SITE_URL}/account/fleet`,
      ],
      rows: [["Bike", fault.label ? `${fault.label} (${fault.bike})` : fault.bike], ["Fault", FAULT_KINDS[fault.kind]]],
    },
    `fault/${fault.bikeId}/${fault.at}`,
  );
}

/** A neighbour's visit was confirmed for the same day. */
export function notifyCallOutOff(job: Job) {
  return sendToCustomer(
    {
      to: job.customer.email,
      subject: "Your call-out charge is off",
      lines: ["Someone near you is having their bike done the same day, so we've taken the call-out off your visit.", `See your new total here:\n${SITE_URL}/visit/${job.reference}.${job.visitKey}`],
      rows: [["Reference", job.reference], ["Your visit", formatDate(job.date) ?? job.date]],
    },
    `street/${job.reference}`,
  );
}

/** Tells the owner a customer has done something on their visit page. */
export function notifyVisitReply(job: Job, what: string) {
  return sendToOwner(
    {
      subject: `${job.customer.name}: ${what} (${job.reference})`,
      replyTo: job.customer.email,
      lines: [`${job.customer.name} replied on their visit page.`, `Open it: ${SITE_URL}/admin/jobs/${job.reference}`],
      rows: [["What", what], ["Phone", job.customer.phone], ...(job.request?.text ? [["They said", job.request.text] as [string, string]] : [])],
    },
    `reply/${job.reference}/${job.history.length}`,
  );
}

export function notifyInvite(to: string, url: string) {
  return sendToCustomer(
    {
      to,
      subject: "Set your Avorria staff password",
      lines: ["You've been given a staff login for Avorria Performance.", `Choose your password here. The link works once and lasts three days:\n${url}`, "If you weren't expecting this, ignore it."],
    },
    `invite/${url.slice(-24)}`,
  );
}

/** The same words whether or not they already have an account, except for what the link does. */
export function notifyClientLink(to: string, url: string, isNew: boolean) {
  return sendToCustomer(
    {
      to,
      subject: isNew ? "Open your Avorria account" : "Choose a new Avorria password",
      lines: [
        isNew ? "Open your account to see your visits, bikes and payments in one place." : "Here's your link to choose a new password.",
        `The link works once and lasts a day:\n${url}`,
        "If you didn't ask for this, ignore it. Nothing changes unless the link is used.",
      ],
    },
    `client-link/${url.slice(-24)}`,
  );
}

export function notifyClientMessage(c: { id: string; name: string; email: string }, text: string, at: string) {
  return sendToOwner(
    {
      subject: `New message from ${c.name}`,
      replyTo: c.email,
      lines: ["A client sent a message from their account.", `Reply here so it stays in one place: ${SITE_URL}/admin/messages/${c.id}`],
      rows: [["Message", text]],
    },
    `client-message/${c.id}/${at}`,
  );
}

export function notifyTeamReply(to: string, id: string, at: string) {
  return sendToCustomer(
    { to, subject: "You've got a reply from Avorria", lines: ["We've replied to your message.", `Read it here:\n${SITE_URL}/account/messages`] },
    `team-reply/${id}/${at}`,
  );
}

/* The office */

/** Something a member of the team has written. The only emails that carry free text, because one of us wrote it. */
export function notifyWritten(to: string, subject: string, text: string, key: string) {
  return sendToCustomer({ to, subject, lines: text.split(/\n{2,}/).filter(Boolean) }, `written/${key}`);
}

export function notifyQuote(q: Quote, path: string) {
  return sendToCustomer(
    {
      to: q.customer.email,
      subject: `Your quote from Avorria Performance (${q.number})`,
      lines: ["Here's the quote you asked for.", `See it in full, and say yes or no, here:\n${SITE_URL}${path}`, "Any questions? Reply to this email."],
      rows: [["Quote", q.number], ["Total", formatGBP(totals(q).total)], ["Good until", formatDate(q.until) ?? q.until]],
    },
    `quote/${path.slice(-24)}/${q.history.length}`,
  );
}

export function notifyQuoteAnswer(q: Quote, id: string) {
  const yes = q.status === "accepted";
  return sendToOwner({ subject: `${yes ? "Accepted" : "Turned down"}: quote ${q.number}, ${formatGBP(totals(q).total)}`, replyTo: q.customer.email, lines: [yes ? "A customer has said yes to a quote. Book the work in and send the invoice." : "A customer has said no to a quote.", `Open it: ${SITE_URL}/admin/quotes/${id}`], rows: [["Customer", q.customer.company || q.customer.name], ["Answered by", q.answeredBy ?? ""]] }, `quote-answer/${id.slice(-24)}/${q.history.length}`);
}

export function notifyInvoice(i: Invoice, path: string, left: number, chase = false) {
  return sendToCustomer(
    {
      to: i.customer.email,
      subject: chase ? `Reminder: invoice ${i.number} was due on ${formatDate(i.due)}` : `Invoice ${i.number} from Avorria Performance`,
      lines: [
        chase ? "This invoice looks unpaid. If you've paid it in the last few days, thank you, and please ignore this." : "Here's your invoice. Thank you for your business.",
        `See it, print it and find how to pay here:\n${SITE_URL}${path}`,
        "Something not right? Reply to this email.",
      ],
      rows: [["Invoice", i.number ?? ""], ["To pay", formatGBP(left)], ["Due", formatDate(i.due) ?? i.due], ...(i.po ? [["Your order", i.po] as [string, string]] : [])],
    },
    `invoice/${path.slice(-24)}/${i.history.length}`,
  );
}

export function notifyInvoicePaid(i: Invoice, id: string, pence: number) {
  const rows: Array<[string, string]> = [["Invoice", i.number ?? ""], ["Paid", formatGBP(pence)]];
  const key = `${id.slice(-24)}/${i.payments.length}`;
  return Promise.all([
    sendToCustomer({ to: i.customer.email, subject: `Thanks, we've got your payment (${i.number})`, lines: ["We've got your payment, thank you.", `Your invoice is here, for your records:\n${SITE_URL}/invoice/${id}`], rows }, `invoice-paid/${key}`),
    sendToOwner({ subject: `Paid: ${formatGBP(pence)}, invoice ${i.number}`, lines: [`${i.customer.company || i.customer.name} has paid online.`, `Open it: ${SITE_URL}/admin/invoices/${id}`], rows }, `invoice-paid-owner/${key}`),
  ]);
}

/** Money that wasn't owed. A person needs to look. */
export function notifyInvoiceProblem(i: Invoice, id: string, pence: number) {
  return sendToOwner(
    { subject: `Check a payment on invoice ${i.number}`, replyTo: i.customer.email, lines: ["An online payment came in for more than was owed on this invoice. It probably needs a refund, which you make in Stripe.", `Open it: ${SITE_URL}/admin/invoices/${id}`], rows: [["Came in", formatGBP(pence)]] },
    `invoice-check/${id.slice(-24)}/${i.extra?.length ?? 0}`,
  );
}

export function notifyOrder(to: string, o: Order, business: string) {
  return sendToCustomer({ to, subject: `Order ${o.number} from ${business}`, lines: ["Please could you supply the following? Reply to confirm the price and delivery date."], rows: o.lines.map((l) => [l.name, `${l.qty}`]) }, `order/${o.number}/${o.history.length}`);
}

export function notifyMorning(day: string, rows: Array<[string, string]>) {
  return sendToOwner({ subject: `Your day: ${formatDate(day)}`, lines: [rows.length ? "Here's what needs you today." : "Nothing needs you this morning.", `Open the office: ${SITE_URL}/admin`], rows }, `morning/${day}`);
}
