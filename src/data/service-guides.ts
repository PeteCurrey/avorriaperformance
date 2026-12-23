import type { PhotoId } from "@/data/photos";

export interface ServiceGuide {
  /** Hero photo, when there is a better one than the service card's. */
  hero?: PhotoId;
  photo: PhotoId;
  /** When this is the right one to book. */
  signs: string[];
  steps: Array<{ title: string; body: string }>;
  questions: Array<{ q: string; a: string }>;
}

export const SERVICE_GUIDES: Record<string, ServiceGuide> = {
  "essential-check": {
    photo: "chain",
    signs: ["You've an event, a holiday or a big ride coming up", "The bike's been in the shed since autumn", "You've just bought it second-hand", "Something feels off and you want to know what"],
    steps: [
      { title: "We look it over by hand", body: "Frame, fork, bars and stem first, because those are the parts that hold you up." },
      { title: "We measure what wears", body: "Chain, pads and tyres get a reading, not a guess." },
      { title: "You get a straight answer", body: "What needs doing now, what can wait, and what each would cost." },
    ],
    questions: [
      { q: "Will you fix things during the check?", a: "Key bolts and tyre pressures, yes. Anything bigger is priced first, and we can often do it on the same visit if there's time." },
      { q: "Is it worth it on an older bike?", a: "Yes. You find out whether it's safe, and whether it's worth spending more on, before you spend it." },
    ],
  },
  "essential-service": {
    photo: "torque",
    signs: ["You ride most weeks", "Gears hesitate or click between sprockets", "Brakes work, but the lever feels different from last year", "It's been about six months since anyone looked at it"],
    steps: [
      { title: "Check and measure", body: "Everything in the Essential Check, so we know what we're working with." },
      { title: "Set it up", body: "Gears indexed, brakes centred, and play taken out of the headset and hubs." },
      { title: "Clean chain, fresh lube", body: "The chain is wiped down and lubed, and your readings are saved." },
    ],
    questions: [
      { q: "Essential or Standard?", a: "If the drivetrain is black and gritty, or a wheel wobbles, choose Standard. If the bike is clean and just needs setting up, this is enough." },
      { q: "How often should I have one?", a: "Every six months suits most weekly riders. Ride through winter or commute daily, and every three to four is better." },
    ],
  },
  "standard-service": {
    photo: "wheel",
    signs: ["The chain leaves a black line on your leg", "A wheel has a slight wobble", "You ride all year but not in huge miles", "It feels slower than it used to"],
    steps: [
      { title: "Degrease", body: "Chain, cassette and rings are cleaned on the bike. Grit is what wears them out." },
      { title: "True both wheels", body: "Each wheel goes in the stand and is straightened against gauges." },
      { title: "Set up and record", body: "Hanger checked, gears and brakes adjusted, and every reading saved." },
    ],
    questions: [
      { q: "Why does cleaning matter so much?", a: "Oil and grit make a grinding paste. A clean chain shifts better and slows the wear on the cassette, which costs far more." },
      { q: "Do you regrease the bearings?", a: "Not in this one. That's in the Complete Service. We check them for play and roughness and tell you if they need it." },
    ],
  },
  "complete-service": {
    photo: "gears",
    signs: ["You ride through winter, or cover big miles", "You can feel grit when you turn the bars or cranks", "It's been a year since a proper strip-down", "You want one visit that covers nearly everything"],
    steps: [
      { title: "Drivetrain off the bike", body: "Chain, cassette, rings and jockey wheels are cleaned properly, away from the frame." },
      { title: "Bearings opened", body: "Headset, bottom bracket and hubs are cleaned and packed with fresh grease." },
      { title: "Rebuild and test", body: "Hanger straightened, every bolt torque-checked, then a test ride." },
    ],
    questions: [
      { q: "How long will you be here?", a: "About three hours. You only need to be around at the start and end, and reachable in between." },
      { q: "What if a bearing is worn out?", a: "We show you, price the replacement, and fit it if you say yes. If we don't have the part with us, we agree a return visit." },
    ],
  },
  "performance-overhaul": {
    photo: "frame",
    signs: ["You race, or ride a bike worth looking after", "It's never been stripped to the frame", "You're getting ready for a season or a big trip", "You've bought used and want to start from zero"],
    steps: [
      { title: "Strip", body: "The bike comes apart, and every part is degreased and inspected." },
      { title: "Service", body: "Brakes bled, pistons freed, hubs serviced, and wheels trued with the spoke tension balanced." },
      { title: "Rebuild", body: "Fresh grease on every joint, bolts to torque, gears set and updated." },
    ],
    questions: [
      { q: "Can you do this in a van?", a: "Yes. The stand, bench, truing stand and bleed kits are all on board. It takes about five hours, so we keep most of the day for it." },
      { q: "What do I get at the end?", a: "The bike, and a full wear report showing what was measured, what was fitted and what's due next." },
    ],
  },
  repairs: {
    photo: "roadBike",
    signs: ["You know exactly what needs doing", "You've bought a part and want it fitted", "You've a list of small jobs across several bikes", "You don't need a full service"],
    steps: [
      { title: "Pick the jobs", body: "Add as many as you like. The price updates as you go." },
      { title: "We bring the tools", body: "Tell us the make and model, so we arrive with the right fittings." },
      { title: "Fit, check, record", body: "Each job is done to the maker's settings, with a quick safety look over the bike." },
    ],
    questions: [
      { q: "Can I supply my own parts?", a: "Yes. The labour price is the same. If you're not sure it fits your bike, send us a photo first." },
      { q: "How do I avoid the call-out charge?", a: "It goes once labour reaches £100, so it's worth saving up a few jobs or adding a second bike." },
    ],
  },
  "brake-bleeding": {
    photo: "torque",
    signs: ["The lever pulls close to the bar", "It firms up when you pump it", "The bite point moves from one pull to the next", "The fluid hasn't been changed in a year or two"],
    steps: [
      { title: "Check pads and rotors", body: "There's no point bleeding a brake that has worn-out or oily pads." },
      { title: "Flush the system", body: "Old fluid and air are pushed out and replaced with fresh." },
      { title: "Set the lever", body: "Reach and bite point are matched to your hand, and to each other." },
    ],
    questions: [
      { q: "Mineral oil or DOT fluid?", a: "Whichever your brakes use. They must never mix, so we carry a separate kit for each." },
      { q: "Will it stop them squealing?", a: "Not usually. Squeal tends to come from contaminated pads or rotors. We check for that first and tell you." },
    ],
  },
  drivetrain: {
    photo: "gears",
    signs: ["The chain skips when you push hard", "Shifts are slow, or miss a gear", "It clicks in one or two gears", "The bike fell on its right-hand side"],
    steps: [
      { title: "Hanger first", body: "A bent hanger causes most poor shifting, and no amount of adjusting hides it." },
      { title: "Then the chain", body: "We measure it. A worn chain on a good cassette is a cheap fix, if it's caught in time." },
      { title: "Set and test", body: "Limits and B-tension are set, then shifting is tested under load." },
    ],
    questions: [
      { q: "Do you work on electronic gears?", a: "Yes. Tell us the brand when you book, so we bring the right charger and cable." },
      { q: "New chain, but it still skips. Why?", a: "The cassette has probably worn to match the old chain. We'll measure both before you buy anything." },
    ],
  },
  "wheel-and-bearing": {
    photo: "wheelMechanic",
    signs: ["The rim swings towards the brake or frame", "You've had a knock or hit a pothole", "A tubeless tyre won't stay up", "The wheel knocks when you rock it"],
    steps: [
      { title: "Into the stand", body: "The wheel comes off the bike so it can be measured properly." },
      { title: "Tension, then true", body: "We check spoke tension first. A straight wheel with uneven tension won't stay straight." },
      { title: "Seal and check", body: "For tubeless, we check the tape and valve, then seat the tyre with the compressor." },
    ],
    questions: [
      { q: "Can a buckled wheel always be saved?", a: "Not always. If the rim is badly dented or cracked, we'll tell you before charging for work that won't last." },
      { q: "How often does sealant need topping up?", a: "Every three to six months for most tyres. It dries out faster in warm weather." },
    ],
  },
  "bike-assembly": {
    photo: "stem",
    signs: ["You've bought a bike online", "It came part-built and you'd like it checked", "You've a bike coming for a birthday or a new job", "You're not confident with a torque wrench"],
    steps: [
      { title: "Leave it in the box", body: "We unpack it, check for transit damage and take photos if anything's wrong." },
      { title: "Build it properly", body: "Every bolt to the maker's torque, and gears and brakes set up rather than just bolted on." },
      { title: "Fit it to you", body: "Saddle and bars are set to your height before your first ride." },
    ],
    questions: [
      { q: "Aren't new bikes ready to ride?", a: "Rarely. Boxed bikes are part-built, and cables, spokes and bearings usually need setting." },
      { q: "What if something's missing?", a: "We record what's missing with photos, so you can go back to the seller, and build as far as is safe." },
    ],
  },
  suspension: {
    photo: "trailRider",
    signs: ["You've never set the sag for your weight", "It dives under braking or feels harsh", "There's an oily ring on the stanchions", "It's had about 50 hours of riding since the last lower-leg service"],
    steps: [
      { title: "Set your weight", body: "Sag is measured with you on the bike in your riding kit." },
      { title: "Tune the feel", body: "Rebound and compression go to a baseline you can adjust from, with the clicks written down." },
      { title: "Check for wear", body: "Stanchions, seals and bushings are inspected, before a dry seal scratches something expensive." },
    ],
    questions: [
      { q: "Set-up or service?", a: "If it's never felt right, start with set-up. If it used to feel good and doesn't now, it's probably due a service." },
      { q: "Do you rebuild dampers?", a: "Those go to a specialist. We take the fork or shock off, price it with you first and refit it when it's back." },
    ],
  },
  "bike-setup": {
    photo: "roadRider",
    signs: ["Your hands, neck or knees ache on longer rides", "You've changed bike, saddle or pedals", "You're riding further than you used to", "You've never had a position set"],
    steps: [
      { title: "Talk first", body: "What you ride, how far, and what bothers you. That decides what we change." },
      { title: "Contact points", body: "Cleats, then saddle, then bars. The order matters, because each one affects the next." },
      { title: "Write it down", body: "Every measurement goes in your Passport, so it can be copied to your next bike." },
    ],
    questions: [
      { q: "What should I wear?", a: "Your normal riding kit and the shoes you use most. Have your pedals on the bike." },
      { q: "Will it fix my knee pain?", a: "A better position helps many riders, but this isn't medical advice. If pain persists, see a physio or your GP." },
    ],
  },
  "custom-builds": {
    photo: "roadBike",
    signs: ["You've a frame and a box of parts", "You're moving a groupset to a new frame", "You know what you want and can't buy it complete", "You'd like someone to check the parts work together"],
    steps: [
      { title: "Check the list", body: "We go through the parts with you before the day, so nothing is missing or won't fit." },
      { title: "Prepare the frame", body: "Threads and faces are checked and bearings fitted. It's the step that stops creaks later." },
      { title: "Build and record", body: "Hoses cut to length, groupset set up, bolts to torque, and the full build written down." },
    ],
    questions: [
      { q: "Can you source parts for me?", a: "Yes. We'll price them with you first. A special order may need a deposit, and we'll agree that before you pay." },
      { q: "Will it be done in one visit?", a: "Most builds take about four hours. Hidden hoses or missing parts can add a second visit, and we'll tell you beforehand." },
    ],
  },
  "e-bike": {
    hero: "ebikeCheck",
    photo: "chain",
    signs: ["You use it most days", "You've done over 500 miles since its last service", "Chains and pads seem to wear out quickly", "It's too heavy to get to a shop"],
    steps: [
      { title: "Wear first", body: "Chain, cassette, pads and rotors are measured. The motor's extra pull wears them faster." },
      { title: "Service the bike", body: "Gears, brakes and bearings are set up as on any other bike." },
      { title: "Look over the electrics", body: "Motor bolts torque-checked, and wiring, battery lock and contacts inspected." },
    ],
    questions: [
      { q: "Do you work on the battery?", a: "No. We check its lock, housing and contacts, but never open one. If it's swollen, damaged or hot, don't charge it, and speak to the maker." },
      { q: "Will it affect my warranty?", a: "We don't open the motor or battery. Check your maker's terms if you're unsure, and we'll give you a record of the work." },
    ],
  },
};
