import type { IntakeRow } from "@/lib/intake";

export interface Message { name: string; email: string; message: string }
export interface Commercial { payload: { organisationName: string; contactName: string; contactEmail: string; contactPhone: string; audienceType: string; fleetSize: string; locations: string; bicycleTypes: string; requirements: string } }
export interface Care { name: string; email: string; postcode: string; plan: string; bikes: number }
export type EnquiryRow = IntakeRow<Message | Commercial | Care>;

/** One shape for the contact form, the business form and the Care waiting list. */
export function readEnquiry(row: Pick<EnquiryRow, "payload">) {
  const p = row.payload;
  if ("payload" in p) {
    const c = p.payload;
    return { name: c.contactName, company: c.organisationName, email: c.contactEmail, phone: c.contactPhone, body: c.requirements, extra: `How many: ${c.fleetSize}. Type: ${c.bicycleTypes}. Where: ${c.locations}` };
  }
  if ("plan" in p) return { name: p.name, company: "", email: p.email, phone: "", body: "", extra: `${p.postcode}, ${p.bikes} ${Number(p.bikes) === 1 ? "bike" : "bikes"}, ${{ "avorria-plus": "Care", "avorria-performance": "Care Performance" }[p.plan] ?? "not sure which plan"}` };
  return { name: p.name, company: "", email: p.email, phone: "", body: p.message, extra: "" };
}
