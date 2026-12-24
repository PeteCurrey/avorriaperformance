import { NextRequest, NextResponse } from "next/server";
import { getServiceBySlug } from "@/data/services";
import { csv, download } from "@/lib/csv";
import { faultsFor, fleetArea, STATE_LABEL } from "@/lib/control/fleet";
import { FAULT_KINDS } from "@/lib/control/labels";
import { currentClient, garage } from "@/lib/control/clients";
import { jobsForEmail, passportsForEmail } from "@/lib/control/jobs";

/** The client's own history as a spreadsheet, or everything we hold on their account. */
export async function GET(request: NextRequest) {
  const client = await currentClient();
  if (!client) return NextResponse.redirect(new URL("/login?as=client", request.url));
  const [jobs, passports] = await Promise.all([jobsForEmail(client.email), passportsForEmail(client.email)]);
  if (request.nextUrl.searchParams.get("type") === "fleet") {
    const { fleet } = await fleetArea();
    const rows = fleet.flatMap((b) => {
      const bike = [b.label, b.name, STATE_LABEL[b.state], b.lastSeen?.date ?? "", b.dueDate ?? ""];
      return b.faults.length
        ? b.faults.map(({ data: f }) => [...bike, f.at.slice(0, 10), FAULT_KINDS[f.kind], f.rideable ? "Yes" : "No", f.text, f.reporter, { open: "Waiting", booked: `On visit ${f.jobRef}`, closed: "Closed" }[f.status], f.closed?.at.slice(0, 10) ?? "", f.closed?.how ?? "", f.closed?.who ?? ""])
        : [[...bike, "", "", "", "", "", "", "", "", ""]];
    });
    return download(csv([["Tag", "Bike", "State now", "Last serviced", "Due", "Fault reported", "Fault", "Could be ridden", "Rider said", "Reported by", "Status", "Closed on", "What was done", "Closed by"], ...rows]), "avorria-safety-record.csv");
  }
  if (request.nextUrl.searchParams.get("type") === "history") {
    const labels = new Map(garage(client, jobs, passports).map((b) => [b.passportId, b.label]));
    const rows = passports.flatMap(({ id, data }) =>
      data.entries.map((e) => [e.date, data.bike, labels.get(id) ?? "", id, e.service, e.workDone, e.parts.join("; "), e.readings.chain, e.readings.frontPads, e.readings.rearPads, e.readings.tyres, e.dueNext, e.jobReference]),
    );
    return download(csv([["Date", "Bike", "Tag", "Passport", "Service", "Work done", "Parts", "Chain", "Front pads", "Rear pads", "Tyres", "Due next", "Visit"], ...rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])))]), "avorria-service-history.csv");
  }
  const { name, email, phone, company, address, postcode, bikes, messages } = client;
  const faults = (await faultsFor(client.id)).map((f) => f.data);
  const visits = jobs.map((j) => ({
    reference: j.reference, status: j.status, date: j.date, time: j.time, address: j.address, postcode: j.postcode, contact: j.customer, notes: j.customerNotes,
    bikes: j.bikes.map((b) => ({ ...b, service: getServiceBySlug(b.serviceSlug)?.name })), parts: j.parts, labourPence: j.labourPence, callOutPence: j.callOutPence, travelFeePence: j.travelFeePence, paid: j.paid,
  }));
  return download(JSON.stringify({ account: { name, email, phone, company, address, postcode, bikes }, messages, faults, visits, passports: passports.map((p) => ({ id: p.id, ...p.data })) }, null, 2), "avorria-my-data.json", "application/json");
}
