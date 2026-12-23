export interface MegaMenuLink {
  label: string;
  href: string;
  detail?: string;
}

export interface MegaMenuColumn {
  heading: string;
  links: MegaMenuLink[];
}

export interface MegaMenuCategory {
  id: string;
  label: string;
  href: string;
  ctaLabel: string;
  columns: MegaMenuColumn[];
  feature: {
    eyebrow: string;
    title: string;
    body: string;
    href: string;
    cta: string;
    image: string;
    imageAlt: string;
  };
}

export const AVORRIA_MEGA_MENU: MegaMenuCategory[] = [
  {
    id: "servicing",
    label: "Workshop & Servicing",
    href: "/services",
    ctaLabel: "All Workshop Services",
    columns: [
      {
        heading: "Core Service Tiers",
        links: [
          {
            label: "Essential Check",
            href: "/services/essential-check",
            detail: "Safety inspection, torque verification & drivetrain tune",
          },
          {
            label: "Essential Service",
            href: "/services/essential-service",
            detail: "Routine mechanical service at your home or workplace",
          },
          {
            label: "Complete Service",
            href: "/services/complete-service",
            detail: "Full strip, ultrasonic clean, bearings & hydraulic care",
          },
          {
            label: "Performance Overhaul",
            href: "/services/performance-overhaul",
            detail: "Flagship bare-frame rebuild & full digital service report",
          },
        ],
      },
      {
        heading: "Specialist Systems",
        links: [
          {
            label: "Hydraulic Brake Bleeding",
            href: "/services/brake-bleeding",
            detail: "Mineral & DOT fluid flush, pad alignment & rotor true",
          },
          {
            label: "Drivetrain & Indexing",
            href: "/services/drivetrain",
            detail: "Electronic & mechanical shifting calibration",
          },
          {
            label: "Wheels, Tubeless & Bearings",
            href: "/services/wheel-and-bearing",
            detail: "Precision wheel truing, hub bearings & tubeless setup",
          },
          {
            label: "New Bike Assembly",
            href: "/services/bike-assembly",
            detail: "Direct-to-consumer build, torque & safety sign-off",
          },
        ],
      },
    ],
    feature: {
      eyebrow: "Mobile Engineering",
      title: "Sprinter L3H2 Mobile Workshop",
      body: "Precision workshop tooling, calibrated torque instruments, and digital service reporting delivered directly to your door.",
      href: "/book",
      cta: "Book Your Service",
      image: "/images/avorria-workshop-sunrise.jpg",
      imageAlt: "AVORRIA Sprinter L3H2 mobile workshop at sunrise",
    },
  },
  {
    id: "performance",
    label: "Performance Engineering",
    href: "/performance",
    ctaLabel: "Performance Engineering Hub",
    columns: [
      {
        heading: "Performance Divisions",
        links: [
          {
            label: "Suspension Servicing",
            href: "/performance/suspension",
            detail: "Fork lower-leg, shock air-can & damper calibration",
          },
          {
            label: "Bike Setup & Ergonomics",
            href: "/performance/bike-setup",
            detail: "Cockpit, cleat, pressure & suspension baseline setup",
          },
          {
            label: "Custom Builds",
            href: "/performance/custom-builds",
            detail: "Bespoke frame-up road, gravel & enduro assemblies",
          },
          {
            label: "E-Bike Mechanical Care",
            href: "/performance/e-bike",
            detail: "High-torque drivetrains, brakes & chassis checks",
          },
        ],
      },
      {
        heading: "Diagnostics & Workshop",
        links: [
          {
            label: "Mobile Workshop Spec",
            href: "/mobile-workshop",
            detail: "Inside the matte graphite Mercedes-Benz Sprinter L3H2",
          },
          {
            label: "Service Calculator & Booking",
            href: "/book",
            detail: "Live postcode coverage check & transparent pricing",
          },
        ],
      },
    ],
    feature: {
      eyebrow: "Suspension Lab",
      title: "Precision Suspension & Setup",
      body: "Lower-leg services, air-can rebuilds, and rider-matched sag and rebound baselines documented straight to your Bike Passport.",
      href: "/performance/suspension",
      cta: "Explore Suspension",
      image: "/images/service-suspension.jpg",
      imageAlt: "Precision bicycle suspension fork engineering",
    },
  },
  {
    id: "care",
    label: "Avorria Care & Passport",
    href: "/memberships",
    ctaLabel: "Explore Avorria Care",
    columns: [
      {
        heading: "Ownership & Intelligence",
        links: [
          {
            label: "Digital Bike Passport",
            href: "/passport",
            detail: "Permanent Bike ID, QR provenance & verified service log",
          },
          {
            label: "AI Bike Doctor",
            href: "/ai-bike-doctor",
            detail: "Contextual diagnostics, compatibility & setup advisor",
          },
          {
            label: "Customer Dashboard",
            href: "/account",
            detail: "Manage bikes, bookings, maintenance & entitlements",
          },
        ],
      },
      {
        heading: "Plans & Memberships",
        links: [
          {
            label: "Avorria Memberships",
            href: "/memberships",
            detail: "Free, Plus & Performance recurring member benefits",
          },
          {
            label: "Preventative Service Plans",
            href: "/service-plans",
            detail: "Structured annual care for road, MTB, suspension & e-bikes",
          },
        ],
      },
    ],
    feature: {
      eyebrow: "Digital Service Record",
      title: "Every Service Verified & Logged",
      body: "A permanent, QR-linked engineering record for every bicycle — protecting resale value, warranty history, and maintenance intervals.",
      href: "/passport",
      cta: "View Bike Passport",
      image: "/images/service-performance.jpg",
      imageAlt: "Precision drivetrain and digital bike inspection",
    },
  },
  {
    id: "experience",
    label: "Events, Business & Areas",
    href: "/events",
    ctaLabel: "Events & Experiences",
    columns: [
      {
        heading: "Community & Clinics",
        links: [
          {
            label: "Events & Clinics",
            href: "/events",
            detail: "Guided ride-outs, maintenance & suspension clinics",
          },
          {
            label: "About Avorria",
            href: "/about",
            detail: "Our engineering standards & regional mission",
          },
          {
            label: "Frequently Asked Questions",
            href: "/faq",
            detail: "Booking, travel zones, parts approval & warranties",
          },
        ],
      },
      {
        heading: "Commercial & Coverage",
        links: [
          {
            label: "Business & Fleet Hub",
            href: "/business",
            detail: "Commercial partnerships, clubs & corporate support",
          },
          {
            label: "Fleet Maintenance",
            href: "/fleet-maintenance",
            detail: "Hire fleets, resorts, schools & multi-location contracts",
          },
          {
            label: "Workplace Pop-Up Servicing",
            href: "/workplace",
            detail: "On-site cycle servicing days for employers",
          },
          {
            label: "Service Coverage Areas",
            href: "/areas",
            detail: "South Yorkshire & East Midlands mobile zones",
          },
        ],
      },
    ],
    feature: {
      eyebrow: "South Yorkshire & East Midlands",
      title: "Precision Wherever You Ride",
      body: "Serving Sheffield, Rotherham, Doncaster, Barnsley, Chesterfield, Worksop, Nottingham, and Derby.",
      href: "/areas",
      cta: "Check Your Area",
      image: "/images/avorria-van-mountains.jpg",
      imageAlt: "AVORRIA Performance Sprinter in moorland terrain",
    },
  },
  {
    id: "portals",
    label: "Portals & Operations",
    href: "/login",
    ctaLabel: "Sign In to Avorria",
    columns: [
      {
        heading: "Customer & Business",
        links: [
          {
            label: "Customer Account",
            href: "/account",
            detail: "Passports, bookings, memberships & AI assistant",
          },
          {
            label: "Fleet Management Portal",
            href: "/fleet",
            detail: "Organisation assets, locations, defects & contracts",
          },
          {
            label: "Contact & Enquiries",
            href: "/contact",
            detail: "Direct workshop & commercial enquiries",
          },
        ],
      },
      {
        heading: "Engineering & Executive",
        links: [
          {
            label: "Engineer Job Portal",
            href: "/engineer",
            detail: "Assigned jobs, inspections, variations & QC",
          },
          {
            label: "Operations Centre",
            href: "/admin/operations",
            detail: "Unified scheduling, parts inventory & dispatch",
          },
          {
            label: "Commercial Intelligence",
            href: "/admin/intelligence",
            detail: "Financial control, VAT separation & KPI reporting",
          },
        ],
      },
    ],
    feature: {
      eyebrow: "Connected Ecosystem",
      title: "Unified Operations & Service Records",
      body: "From roadside dispatch to digital Bike Passports and executive financial control — built on one integrated AVORRIA platform.",
      href: "/account",
      cta: "Open Account",
      image: "/images/hero-workshop.jpg",
      imageAlt: "AVORRIA precision workshop interior",
    },
  },
];
