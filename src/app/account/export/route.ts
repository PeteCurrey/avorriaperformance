import { NextRequest, NextResponse } from "next/server";
import { getServiceBySlug } from "@/data/services";
import { csv, download } from "@/lib/csv";
import { currentClient } from "@/lib/control/clients";
import { jobsForEmail, passportsForEmail } from "@/lib/control/jobs";

/** The client's own history as a spreadsheet, or everything we hold on their account. */
export async function GET(request: NextRequest) {
  const client = await currentClient();
  if (!client) return NextResponse.redirect(new URL("/login?as=client", request.url));
  const [jobs, passports] = await Promise.all([jobsForEmail(client.email), passportsForEmail(client.email)]);
  if (request.nextUrl.searchParams.get("type") === "history") {
    const tag = (name: string, type: string) => client.bikes.find((b) => b.type === type && b.name.trim().toLowerCase() === name.trim().toLowerCase())?.label ?? "";
    const rows = passports.flatMap(({ id, data }) =>
      data.entries.map((e) => [e.date, data.bike, tag(data.bike, data.type), id, e.service, e.workDone, e.parts.join("; "), e.readings.chain, e.readings.frontPads, e.readings.rearPads, e.readings.tyres, e.dueNext, e.jobReference]),
    );
    return download(csv([["Date", "Bike", "Tag", "Passport", "Service", "Work done", "Parts", "Chain", "Front pads", "Rear pads", "Tyres", "Due next", "Visit"], ...rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])))]), "avorria-service-history.csv");
  }
  const { name, email, phone, company, address, postcode, bikes, messages } = client;
  const visits = jobs.map((j) => ({
    reference: j.reference, status: j.status, date: j.date, time: j.time, address: j.address, postcode: j.postcode, contact: j.customer, notes: j.customerNotes,
    bikes: j.bikes.map((b) => ({ ...b, service: getServiceBySlug(b.serviceSlug)?.name })), parts: j.parts, labourPence: j.labourPence, callOutPence: j.callOutPence, travelFeePence: j.travelFeePence, paid: j.paid,
  }));
  return download(JSON.stringify({ account: { name, email, phone, company, address, postcode, bikes }, messages, visits, passports: passports.map((p) => ({ id: p.id, ...p.data })) }, null, 2), "avorria-my-data.json", "application/json");
}
