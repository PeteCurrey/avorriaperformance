import { getServiceBySlug, priceLabel } from "@/data/services";

export interface MegaMenuLink {
  label: string;
  href: string;
  detail: string;
  price?: string;
}

export interface MegaMenuSection {
  id: string;
  label: string;
  /** The section's own page, shown as the first, larger link. */
  lead: { label: string; href: string };
  links: MegaMenuLink[];
  image: { src: string; alt: string; focus?: string; caption: string };
}

/** Name, price and link come from the service list, so the menu can't fall out of step with it. */
function service(slug: string, detail: string): MegaMenuLink {
  const s = getServiceBySlug(slug)!;
  return { label: s.name, href: s.routePath, detail, price: priceLabel(s) };
}

/** Read on the server and passed to the header, which keeps the service list out of every page's download. */
export const MEGA_MENU: MegaMenuSection[] = [
  {
    id: "servicing",
    label: "Servicing",
    lead: { label: "Every service and price", href: "/services" },
    links: [
      service("essential-check", "Is it safe to ride?"),
      service("essential-service", "Brakes, gears and bolts"),
      service("standard-service", "Adds a drivetrain clean and wheels"),
      service("complete-service", "The yearly strip and rebuild"),
      service("performance-overhaul", "Down to the bare frame"),
      service("repairs", "Pick single jobs"),
      service("brake-bleeding", "Fresh fluid, firm lever"),
      service("drivetrain", "Shifting, chain and cassette"),
      service("wheel-and-bearing", "Truing and tubeless"),
      service("bike-assembly", "Boxed bike, built properly"),
    ],
    image: { src: "/images/service-complete.jpg", alt: "", caption: "Every job is done inside the van, on your drive." },
  },
  {
    id: "performance",
    label: "Performance",
    lead: { label: "Suspension, fit and builds", href: "/performance" },
    links: [
      service("suspension", "Fork and shock set-up or service"),
      service("bike-setup", "Saddle, bars and cleats"),
      service("custom-builds", "Your frame and parts, built up"),
      service("e-bike", "Brakes, drivetrain and motor mounts"),
    ],
    image: { src: "/images/service-suspension.jpg", alt: "", caption: "Suspension is set to your weight and how you ride." },
  },
  {
    id: "care",
    label: "Care plans",
    lead: { label: "Compare Care plans", href: "/memberships" },
    links: [
      { label: "Bike Passport", href: "/passport", detail: "A service record for every bike" },
      { label: "Ask the desk", href: "/ai-bike-doctor", detail: "Describe a fault, get a likely cause" },
      { label: "Gift cards", href: "/gift-cards", detail: "A workshop visit for someone else" },
      { label: "Questions", href: "/faq", detail: "Parts, payment, space and weather" },
      { label: "Booking terms", href: "/terms", detail: "Cancelling, call-out and guarantee" },
    ],
    image: { src: "/images/service-safety-check.jpg", alt: "", caption: "We record what we find and tell you when it's due." },
  },
  {
    id: "workshop",
    label: "The workshop",
    lead: { label: "Look inside the van", href: "/mobile-workshop" },
    links: [
      { label: "The van shop", href: "/van-shop", detail: "Spares, ride fuel and bags on board" },
      { label: "Areas we cover", href: "/areas", detail: "Sheffield to Nottingham and Derby" },
      { label: "Street Days", href: "/street-days", detail: "Share a visit, skip the call-out" },
      { label: "Events", href: "/events", detail: "Clinics and trail days" },
      { label: "About", href: "/about", detail: "Who we are" },
      { label: "Contact", href: "/contact", detail: "Send us a message" },
    ],
    image: { src: "/images/workshop-interior.jpg", alt: "", caption: "A full workshop that parks outside." },
  },
  {
    id: "business",
    label: "Business",
    lead: { label: "Avorria for business", href: "/business" },
    links: [
      { label: "Workplace days", href: "/workplace", detail: "Staff bikes serviced at work" },
      { label: "Fleets", href: "/fleet-maintenance", detail: "Hire, delivery and pool bikes" },
      { label: "Fault tags", href: "/fleet-maintenance#tags", detail: "Riders scan a bike to report a fault" },
    ],
    image: { src: "/images/van-fleet.jpg", alt: "", focus: "26% 50%", caption: "One visit, as many bikes as you have." },
  },
];
