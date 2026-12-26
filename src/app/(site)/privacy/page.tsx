import { PageHero } from "@/components/layout/PageHero";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Avorria Performance collects when you book or ask a question, why, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS: Array<{ id?: string; h: string; p: string }> = [
  {
    h: "What we collect",
    p: "When you book, we ask for your name, email, phone number, address and details of your bike. When you join the Care list, we ask for your name, email, postcode and number of bikes. Business enquiries include your organisation's details.",
  },
  {
    h: "Why we use it",
    p: "To price and carry out your visit, contact you about it, and keep your bike's service record. We only email you about Care if you asked us to. We don't sell your details.",
  },
  {
    h: "The workshop desk",
    p: "When AI is switched on, the description and any photo you send are processed by Anthropic, the company behind the Claude AI model, which may keep them for a limited period. We don't save photos. If you go on to book, a short summary of the fault is added to your booking. Please don't include personal details in your description.",
  },
  {
    id: "chat",
    h: "The booking chat",
    p: "When AI is switched on, what you type in the chat is processed by Anthropic too. We take out email addresses and phone numbers first, and keep a copy for up to 90 days so we can check the answers were right. The booking form inside the chat goes straight to our booking system, not to the AI.",
  },
  {
    h: "Running the office",
    p: "We keep notes about our work for you, such as what we agreed on a call, with any quotes and invoices. When AI is switched on, our team uses an AI assistant to look up visits, customers and invoices, and to draft replies. Anthropic processes the names, visit details, notes and enquiries needed to answer. We take out email addresses and phone numbers first. The AI can't send, book or bill anything itself: one of us checks it and does that.",
  },
  {
    h: "Quotes and invoices",
    p: "Each quote and invoice has a private link that shows your name, business and address. Anyone with the link can open it, so only share it with people who need it. If you accept a quote online, we keep the name you type and the time.",
  },
  {
    h: "Your visit page and Passport",
    p: "Each booking has a private link where you can see the visit, approve parts and ask to change it. Anyone with the link can open it, so keep it to yourself. A Passport page shows the bike, the work and the readings, never your name or address.",
  },
  {
    h: "If you won't be there",
    p: "If you tell us where to find the bike, only our team sees that note and you see it on your visit page. Please don't write door or lock codes in it. We'll ring you for those, and we don't keep them.",
  },
  {
    h: "Paying online",
    p: "Card and bank payments are taken by Stripe, on its own page or its card reader, so we never see your card number. We send Stripe your email, the amount and your visit or invoice reference, and it tells us when you've paid. Stripe may also use your details to prevent fraud and meet its own legal duties.",
  },
  {
    h: "Gift cards",
    p: "When you buy one, we keep your name and email, and the names and message you put on the card. We send it to you, not to the person it's for. Anyone with its link can see the card, but not your email.",
  },
  {
    h: "Service reminders",
    p: "When your bike is due, we may email you a day, a time and a price for its next visit. We use your last visit to work that out, and we rely on our legitimate interest in looking after bikes we've already serviced. You can say no when you book, turn reminders off in your account, or stop them from any reminder. We then keep a scrambled form of your email address, so we remember not to send more. We remove offers after 180 days.",
  },
  {
    h: "Street Days",
    p: "If your visit is confirmed, people in the same part of the postcode can see that we're nearby that day and book it too. They see the day and the first part of the postcode, such as S10 3. They never see your name, address or booking.",
  },
  {
    id: "tags",
    h: "Fault tags on bikes",
    p: "If you scan a tag to report a fault, we save what you tell us, your first name if you give it, and your photo. The person or business that looks after the bike can see it, and so can our team. Other people who scan the tag see only the type of fault and the date. Please keep faces and personal details out of it. It's kept with the bike's safety record until the owner closes their account.",
  },
  {
    h: "Your account",
    p: "If you open an account, we keep your name, contact details, address, saved bikes and any messages you send us. You confirm your email first, so only you can see visits booked with it. Signing in sets one cookie that keeps you signed in for up to 30 days. You can download your data or close your account at any time from the Details page.",
  },
  {
    h: "Photos of your bike",
    p: "Our engineers may photograph your bike before, during and after the work, so you can see what we found. Only you, our team and anyone you give your visit link to can see them. Ask us if you'd like one removed.",
  },
  {
    h: "Who else handles it",
    p: "Our website is hosted by Cloudflare, booking details are stored with Supabase and our emails are sent by Resend and card payments are handled by Stripe. They process data on our behalf.",
  },
  {
    h: "How long we keep it",
    p: "Booking records are kept for as long as needed for tax and warranty purposes. You can leave the Care list at any time. Closing your account deletes your sign-in, saved bikes and messages, but not the records of past visits, our notes on them, quotes or invoices.",
  },
  {
    h: "Your rights",
    p: "You can ask to see, correct or delete what we hold about you, or object to how we use it. You can also complain to the Information Commissioner's Office at ico.org.uk.",
  },
];

export default function PrivacyPage() {
  return (
    <>
    <PageHero photo="tools" size="short" title="Privacy" intro="What we collect, why, and how to have it removed." />
    <div className="mx-auto max-w-[760px] px-5 pb-20 pt-6 sm:px-8">
      {SECTIONS.map((s) => (
        <section key={s.h} id={s.id} className="mt-8 scroll-mt-24">
          <h2 className="text-2xl">{s.h}</h2>
          <p className="mt-2 text-muted">{s.p}</p>
        </section>
      ))}
      <p className="mt-8">
        To make a request, <Link href="/contact" className="underline underline-offset-4">contact us</Link>.
      </p>
    </div>
    </>
  );
}
