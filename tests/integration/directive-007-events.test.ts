import { describe, it, expect } from "vitest";
import { readEcosystemDb, registerCustomerUser, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  cancelUserEventRegistration,
  checkInTicketByCode,
  registerUserForEvent,
} from "@/lib/events/service";
import { recommendEventsForCustomer } from "@/lib/events/ai-events";

describe("Directive 007 — Events, Ticketing, Capacity Concurrency, QR Check-In & AI", () => {
  it("prevents overbooking under concurrent registrations and promotes waitlist on cancellation", async () => {
    const db = await readEcosystemDb();
    const capEventId = `evt-cap-${Date.now()}`;
    db.events.push({
      id: capEventId,
      slug: `cap-test-${Date.now()}`,
      title: "Limited Capacity Clinic",
      category: "workshop-clinic",
      description: "2-seat capacity concurrency test.",
      imageUrl: "/images/service-essential.jpg",
      eventDate: "2027-03-01T10:00:00Z",
      location: "Sheffield",
      venue: "Kelham Hub",
      capacity: 2,
      pricePence: 2000,
      memberExclusive: false,
      published: true,
      status: "registration_open",
      organiserIds: ["usr-tech-1"],
      ticketTypes: [
        { id: "tkt-cap", name: "Standard", pricePence: 2000, memberDiscountPercent: 20, capacity: 2 },
      ],
    });
    await writeEcosystemDb(db);

    const u1 = (await registerCustomerUser({ name: "U1", email: `u1-${Date.now()}@ex.com`, password: "Password123!" })).user!;
    const u2 = (await registerCustomerUser({ name: "U2", email: `u2-${Date.now()}@ex.com`, password: "Password123!" })).user!;
    const u3 = (await registerCustomerUser({ name: "U3", email: `u3-${Date.now()}@ex.com`, password: "Password123!" })).user!;

    const db2 = await readEcosystemDb();
    // Concurrent registrations for 3 users on a 2-spot event
    const [r1, r2, r3] = await Promise.all([
      registerUserForEvent(db2, { eventId: capEventId, userId: u1.id, userName: u1.name, userRole: "customer" }),
      registerUserForEvent(db2, { eventId: capEventId, userId: u2.id, userName: u2.name, userRole: "customer" }),
      registerUserForEvent(db2, { eventId: capEventId, userId: u3.id, userName: u3.name, userRole: "customer" }),
    ]);

    const confirmed = [r1, r2, r3].filter((r) => r.registration?.status === "confirmed");
    const waitlisted = [r1, r2, r3].filter((r) => r.registration?.status === "waitlisted");
    expect(confirmed.length).toBe(2);
    expect(waitlisted.length).toBe(1);
    expect(waitlisted[0].registration?.ticketCode).toBeUndefined();

    // Cancel one confirmed registration -> promotes waitlist user and generates ticketCode
    const cancelRes = await cancelUserEventRegistration(db2, {
      eventId: capEventId,
      userId: confirmed[0].registration!.userId,
    });
    expect(cancelRes.ok).toBe(true);
    expect(cancelRes.promotedRegistrationId).toBe(waitlisted[0].registration!.id);
    expect(waitlisted[0].registration!.status).toBe("confirmed");
    expect(waitlisted[0].registration!.ticketCode).toMatch(/^AV-TKT-/);

    await writeEcosystemDb(db2);
  });

  it("enforces member-exclusive gating, organiser-only QR check-in, and duplicate check-in rejection", async () => {
    const db = await readEcosystemDb();
    const freeUser = (await registerCustomerUser({ name: "Free", email: `free-ev-${Date.now()}@ex.com`, password: "Password123!" })).user!;
    const db2 = await readEcosystemDb();

    // Free user cannot register for member-exclusive evt-2
    const denied = await registerUserForEvent(db2, {
      eventId: "evt-2",
      userId: freeUser.id,
      userName: freeUser.name,
      userRole: "customer",
    });
    expect(denied.ok).toBe(false);
    expect(denied.statusCode).toBe(403);

    // Public event evt-1 allows registration with Bike Passport linkage
    const regOk = await registerUserForEvent(db2, {
      eventId: "evt-1",
      userId: "usr-customer-1",
      userName: "Alex Mercer",
      userRole: "customer",
      passportId: "AV-BIKE-1001",
    });
    expect(regOk.ok).toBe(true);
    const ticketCode = regOk.registration!.ticketCode!;
    expect(ticketCode).toMatch(/^AV-TKT-/);

    // Customer cannot check in tickets
    const badCheckin = checkInTicketByCode(db2, {
      ticketCode,
      actorUserId: freeUser.id,
      actorRole: "customer",
    });
    expect(badCheckin.statusCode).toBe(403);

    // Assigned organiser (usr-tech-1) checks in ticket once; duplicate check-in returns 409
    const goodCheckin = checkInTicketByCode(db2, {
      ticketCode,
      actorUserId: "usr-tech-1",
      actorRole: "technician",
    });
    expect(goodCheckin.ok).toBe(true);

    const dupCheckin = checkInTicketByCode(db2, {
      ticketCode,
      actorUserId: "usr-tech-1",
      actorRole: "technician",
    });
    expect(dupCheckin.statusCode).toBe(409);

    // AI Event Intelligence recommends relevant events with maintenance note
    const recs = recommendEventsForCustomer(db2, {
      userId: "usr-customer-1",
      declaredInterests: ["suspension"],
    });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].preEventMaintenanceNote).toContain("Essential Check");
  });
});
