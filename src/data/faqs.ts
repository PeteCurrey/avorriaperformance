import type { PhotoId } from "@/data/photos";
import { CALL_OUT_NOTE } from "@/data/services";
import { CANCEL_SHORT } from "@/data/terms";

/** Used by the questions page and by the chat. */
export const FAQ_GROUPS: Array<{ title: string; photo: PhotoId; items: Array<{ q: string; a: string }> }> = [
  {
    title: "The visit",
    photo: "vanDriveway",
    items: [
      { q: "How does a visit work?", a: "We park, you hand over the bike, and we work on it in the van. Before we leave, we show you what we found and save it to the bike's Passport." },
      { q: "Do I have to be there?", a: "No. Tell us it's in the shed or at reception when you book. We photograph the bike when we arrive and when we put it back. Just keep your phone on, in case we need a yes on a part." },
      { q: "How much space do you need?", a: "A normal parking space, with room to open the side door. A drive, the kerb or a work car park all work." },
      { q: "Do you need power or water?", a: "No. The van carries what it needs." },
      { q: "What if it rains?", a: "We work inside the van, so the visit goes ahead. We'd only move it for something like snow, ice or a severe wind warning, and you'd pay nothing." },
      { q: "How long will it take?", a: "From about 45 minutes for a check to five hours for a full overhaul. Each service page shows its own time." },
      { q: "Where do you go?", a: "Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham and Derby." },
    ],
  },
  {
    title: "Price and payment",
    photo: "tools",
    items: [
      { q: "Is there a call-out charge?", a: `${CALL_OUT_NOTE} It's one charge per visit, so booking two bikes together often avoids it. Some areas also have a travel charge. Your quote shows both before you book.` },
      { q: "Can I avoid the call-out charge?", a: "Yes. Share the day with a neighbour. When someone in your part of the postcode books the same day, neither of you pays a call-out. Once your visit is confirmed, your visit page has a link to share. It never shows your name or address." },
      { q: "Are parts included?", a: "No. The price covers labour, plus grease, oil and cleaning. If something needs replacing, we show you the reading and the price, and only fit it if you agree." },
      { q: "Do you sell anything from the van?", a: "Yes, a small range: everyday spares, ride fuel, bags, tools and lights. You can ask us to bring something when you book, or look at the shelf while we're there. You only pay for it if you still want it on the day." },
      { q: "Can I supply my own parts?", a: "Yes, and the labour price is the same. Tell us what you have when you book, so we can check it fits." },
      { q: "When do I pay?", a: "Once the work is done. You can pay by card or gift card on your visit page, or pay your technician. We take nothing when you book." },
      { q: "Do you sell gift cards?", a: "Yes, from £25. They can be used on any service, part or charge for 24 months." },
      { q: "Can I change or cancel?", a: `${CANCEL_SHORT} You also have 14 days after we confirm to change your mind for any reason, with no late fee. The booking terms explain both.` },
    ],
  },
  {
    title: "The work",
    photo: "fork",
    items: [
      { q: "Do you work on e-bikes?", a: "Yes: brakes, drivetrain, wheels and motor mounts. We don't open or repair batteries." },
      { q: "Which bikes do you service?", a: "Road, gravel, mountain, time-trial, commuter and electric bikes. If yours is unusual, send us a message first." },
      { q: "Do you do electronic gears?", a: "Yes. Tell us the brand when you book, so we bring the right charger and cable." },
      { q: "What won't you do?", a: "Repair frames, open batteries or rebuild dampers. Those need a specialist, and we'll say so before you book." },
      { q: "What if something isn't right afterwards?", a: "Our work is guaranteed for 30 days. Tell us and we'll put it right. Parts carry their maker's warranty." },
    ],
  },
  {
    title: "Booking",
    photo: "roadBike",
    items: [
      { q: "Can I pick an exact time?", a: "Yes. The booking form shows the real gaps in our diary for the work you've picked. We then confirm it by email or phone. A very long job starts with a part of the day, and we plan the rest with you." },
      { q: "I don't know what's wrong. What do I book?", a: "Ask the desk, or book an Essential Check. We'll find the fault and price the fix before doing it." },
      { q: "Will you remind me when the bike is due?", a: "If you'd like. When something's due, we email you a day we're already nearby and a set price, and you can book it in one tap. You can say no when you book, or stop the emails at any time." },
      { q: "Do you look after fleets?", a: "Yes. Put a free QR tag on each bike and riders can report a fault with no app or login. You see which bikes are off the road, and book them all in one visit with one invoice." },
      { q: "Can you do several bikes in one visit?", a: "Yes. Add each bike when you book. It's one call-out at most, and it often clears the call-out charge altogether." },
    ],
  },
];

export const FAQS = FAQ_GROUPS.flatMap((g) => g.items);
