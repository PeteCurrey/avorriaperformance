import { z } from "zod";
import { addOnsFor } from "@/data/add-ons";
import { getServiceBySlug } from "@/data/services";

export const ukPostcodeRegex = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

export const bookingBikeSchema = z.object({
  bicycleType: z.enum([
    "road",
    "gravel",
    "mountain",
    "e-bike",
    "hybrid-commuter",
    "time-trial",
    "cargo-utility",
  ]),
  makeAndModel: z.string().trim().min(2, "Enter bicycle make and model").max(120),
  serviceSlug: z
    .string()
    .refine((slug) => Boolean(getServiceBySlug(slug)), "Select a valid published service"),
  extraIds: z.array(z.string()).default([]),
  registeredBikeId: z.string().optional(),
  savedBikeId: z.string().max(60).optional(),
});

export const bookingRequestSchema = z.object({
  postcode: z
    .string()
    .trim()
    .regex(ukPostcodeRegex, "Enter a valid UK postcode (e.g. S10 3AB)"),
  serviceLocation: z.enum(["home", "workplace", "other"]),
  addressLine: z.string().trim().min(4, "Enter street address or location details").max(200),
  bikes: z.array(bookingBikeSchema).min(1, "Add at least one bicycle").max(6),
  additionalNotes: z.string().trim().max(1200).optional(),
  shelfIds: z.array(z.string().max(80)).max(20).optional(),
  preferredDate: z.string().trim().min(8, "Select a preferred date"),
  preferredWindow: z.enum(["morning", "midday", "afternoon"]),
  preferredTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.").optional(),
  handover: z.enum(["meet", "leave", "reception"]).optional(),
  handoverNote: z.string().trim().max(300).optional(),
  customerName: z.string().trim().min(2, "Enter your full name").max(120),
  customerEmail: z.string().trim().email("Enter a valid email address"),
  customerPhone: z.string().trim().min(7, "Enter a valid contact telephone number").max(30),
  photoNames: z.array(z.string().max(120)).max(5).optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "You must accept the Avorria booking & cancellation terms" }),
  }),
  requestedEarlyStart: z.literal(true, {
    errorMap: () => ({ message: "Please agree that we can start work within your 14-day cancellation period" }),
  }),
  acceptedAdditionalWorkPolicy: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm you understand additional parts/work require prior approval",
    }),
  }),
  useEntitlementId: z.string().optional(),
  noReminders: z.boolean().optional(),
  /** Set when the customer was shown the no-call-out price, so we never charge more than they saw. */
  nearbyPrice: z.boolean().optional(),
  source: z.enum(["website", "chat"]).optional(),
  /** Asked to hear when Avorria Care opens. */
  careInterest: z.enum(["avorria-plus", "avorria-performance"]).optional(),
}).superRefine((b, ctx) => {
  b.bikes.forEach((bike, i) => {
    const service = getServiceBySlug(bike.serviceSlug);
    const wrong = service && addOnsFor(service).find((a) => bike.extraIds.includes(a.id) && !a.types.includes(bike.bicycleType));
    if (wrong) ctx.addIssue({ code: "custom", path: ["bikes", i, "extraIds"], message: `${wrong.name} isn't available for that type of bike. Take it off and send it again.` });
  });
  if (b.handover && b.handover !== "meet" && (b.handoverNote ?? "").length < 3) {
    ctx.addIssue({ code: "custom", path: ["handoverNote"], message: "Tell us where to find the bike." });
  }
});

export const commercialEnquirySchema = z.object({
  organisationName: z.string().trim().min(2, "Enter organisation or company name").max(150),
  contactName: z.string().trim().min(2, "Enter contact name").max(120),
  contactEmail: z.string().trim().email("Enter a valid work email address"),
  contactPhone: z.string().trim().min(7, "Enter a valid phone number").max(30),
  audienceType: z.enum([
    "employer-workplace",
    "bicycle-retailer",
    "cycling-club",
    "event-organiser",
    "commercial-fleet",
    "delivery-utility",
  ]),
  fleetSize: z.string().trim().min(1, "Indicate approximate number of bicycles").max(60),
  locations: z.string().trim().min(2, "Enter site location(s) or postcodes").max(200),
  bicycleTypes: z.string().trim().min(2, "Describe the bicycle types").max(200),
  requirements: z.string().trim().min(10, "Briefly describe your servicing requirements").max(2000),
});
