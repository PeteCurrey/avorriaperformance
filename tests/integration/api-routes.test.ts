import { describe, it, expect } from "vitest";
import { GET as getServices } from "@/app/api/services/route";
import { POST as postBooking } from "@/app/api/bookings/route";
import { POST as postEnquiry } from "@/app/api/enquiries/route";
import { NextRequest } from "next/server";

describe("API routes integration", () => {
  it("GET /api/services returns published service catalogue", async () => {
    const res = await getServices();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Array.isArray(json.services)).toBe(true);
    expect(json.services.length).toBeGreaterThanOrEqual(12);
  });

  it("POST /api/bookings rejects invalid postcode and creates valid booking", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/bookings", {
      method: "POST",
      body: JSON.stringify({ postcode: "INVALID" }),
    });
    const badRes = await postBooking(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest("http://localhost:3000/api/bookings", {
      method: "POST",
      body: JSON.stringify({
        postcode: "S10 3AB",
        serviceLocation: "home",
        addressLine: "14 Oakbrook Road",
        bikes: [
          {
            bicycleType: "road",
            makeAndModel: "Canyon Ultimate CF SL",
            serviceSlug: "complete-service",
            extraIds: [],
          },
        ],
        preferredDate: "2027-01-15",
        preferredWindow: "morning",
        customerName: "Alex Mercer",
        customerEmail: "alex@example.com",
        customerPhone: "07700900123",
        acceptedTerms: true,
        requestedEarlyStart: true,
        acceptedAdditionalWorkPolicy: true,
      }),
    });
    const goodBody = await goodReq.clone().json();
    for (const missing of ["acceptedTerms", "requestedEarlyStart"]) {
      const refused = await postBooking(
        new NextRequest("http://localhost:3000/api/bookings", {
          method: "POST",
          body: JSON.stringify({ ...goodBody, [missing]: false }),
        }),
      );
      expect(refused.status).toBe(400);
    }

    const goodRes = await postBooking(goodReq);
    expect(goodRes.status).toBe(201);
    const data = await goodRes.json();
    expect(data.reference).toMatch(/^AV-/);
    expect(data.paymentStatus).toBe("not_charged_prelaunch");
    expect(data.estimatedTotalPence).toBe(17100);
  });

  it("POST /api/enquiries validates and persists commercial enquiry", async () => {
    const req = new NextRequest("http://localhost:3000/api/enquiries", {
      method: "POST",
      body: JSON.stringify({
        organisationName: "Sheffield Engineering Ltd",
        contactName: "Sam Taylor",
        contactEmail: "sam@example.com",
        contactPhone: "0114 200 0000",
        audienceType: "employer-workplace",
        fleetSize: "20 commuter bikes",
        locations: "Sheffield S1",
        bicycleTypes: "Commuter & e-bikes",
        requirements: "Quarterly workplace clinic for staff bicycles.",
      }),
    });
    const res = await postEnquiry(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.reference).toMatch(/^AV-COM-/);
  });
});
