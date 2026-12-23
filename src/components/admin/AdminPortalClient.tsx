"use client";

import { useState } from "react";
import { formatGBP } from "@/data/services";
import { AuditLogEntry, AvorriaEvent, BookingRecord, CommercialEnquiryRecord } from "@/types/domain";

interface CommercialMetrics {
  totalCustomers: number;
  activeRegisteredBikes: number;
  repeatCustomers: number;
  activePaidMemberships: number;
  freeMemberships: number;
  collectedMrrPence: number;
  collectedArrPence: number;
  collectedServiceRevenuePence: number;
  collectedFleetRevenuePence: number;
  projectedFleetContractPence: number;
  projectedBookingPipelinePence: number;
  totalBookings: number;
  totalCommercialEnquiries: number;
  totalEvents: number;
  totalAuditLogs: number;
}

export function AdminPortalClient({
  metrics,
  recentBookings,
  recentEnquiries,
  initialEvents,
  auditLogs,
}: {
  metrics: CommercialMetrics;
  recentBookings: BookingRecord[];
  recentEnquiries: CommercialEnquiryRecord[];
  initialEvents: AvorriaEvent[];
  auditLogs: AuditLogEntry[];
}) {
  const [events, setEvents] = useState(initialEvents);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState("2027-03-15");
  const [capacity, setCapacity] = useState(20);
  const [pricePence, setPricePence] = useState(0);
  const [memberExclusive, setMemberExclusive] = useState(false);
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category: "workshop-clinic",
        description,
        eventDate: `${eventDate}T10:00:00Z`,
        location,
        capacity,
        pricePence,
        memberExclusive,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setEvents((prev) => [...prev, data.event]);
      setTitle("");
      setDescription("");
      setMsg(`Event "${data.event.title}" published.`);
    } else {
      setMsg(data.error || "Unable to create event.");
    }
  }

  return (
    <div className="space-y-12">
      <div className="border-b border-line pb-8">
        <p className="mono-label text-accent">Operational Control Centre &amp; Commercial Reporting</p>
        <h1 className="font-display text-4xl text-ink mt-1">AVORRIA Admin</h1>
      </div>

      {/* COMMERCIAL REPORTING — COLLECTED VS PROJECTED */}
      <section className="space-y-4">
        <h2 className="mono-label text-accent">
          Commercial Reporting (Collected vs Projected Revenue Separated)
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Total Customers</p>
            <p className="text-3xl font-light text-ink mt-2">{metrics.totalCustomers}</p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Active Registered Bikes</p>
            <p className="text-3xl font-light text-ink mt-2">{metrics.activeRegisteredBikes}</p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Collected MRR / ARR</p>
            <p className="text-2xl font-mono text-ink mt-2">
              {formatGBP(metrics.collectedMrrPence)} / {formatGBP(metrics.collectedArrPence)}
            </p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Collected Fleet Revenue</p>
            <p className="text-2xl font-mono text-accent mt-2">
              {formatGBP(metrics.collectedFleetRevenuePence)}
            </p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Projected Fleet Contracts</p>
            <p className="text-2xl font-mono text-ink mt-2">
              {formatGBP(metrics.projectedFleetContractPence)}
            </p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Projected Booking Pipeline</p>
            <p className="text-2xl font-mono text-ink mt-2">
              {formatGBP(metrics.projectedBookingPipelinePence)}
            </p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Paid / Free Memberships</p>
            <p className="text-2xl font-mono text-ink mt-2">
              {metrics.activePaidMemberships} / {metrics.freeMemberships}
            </p>
          </div>
          <div className="rounded-card border border-line bg-raised p-6">
            <p className="mono-label text-muted">Commercial Enquiries</p>
            <p className="text-3xl font-light text-ink mt-2">
              {metrics.totalCommercialEnquiries}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="rounded-card lg:col-span-6 border border-line bg-raised p-7 space-y-4">
          <h2 className="mono-label text-accent">Create &amp; Publish Event</h2>
          <form onSubmit={handleCreateEvent} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Event Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                placeholder="Capacity"
                className="border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
              <input
                type="number"
                required
                value={pricePence}
                onChange={(e) => setPricePence(Number(e.target.value))}
                placeholder="Price (pence)"
                className="border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={memberExclusive}
                onChange={(e) => setMemberExclusive(e.target.checked)}
                className="accent-accent"
              />
              Members-Exclusive Event
            </label>
            <textarea
              rows={3}
              required
              placeholder="Event description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
            />
            <button
              type="submit"
              className="bg-accent-fill px-6 py-3 mono-label text-on-fill font-medium hover:bg-invert"
            >
              Publish Event ({events.length} active)
            </button>
            {msg && <p className="text-xs text-accent">{msg}</p>}
          </form>
        </div>

        <div className="rounded-card lg:col-span-6 border border-line bg-raised p-7 space-y-4">
          <h2 className="mono-label text-accent">Security &amp; Operations Audit Log</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-muted">No audit events recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="border-b border-line pb-2 flex justify-between gap-4">
                  <span className="text-ink">
                    <span className="font-mono text-accent">{log.action}</span> · {log.entityType}:{" "}
                    {log.entityId}
                  </span>
                  <span className="text-muted shrink-0">{log.actorRole}</span>
                </div>
              ))
            )}
          </div>
          <div className="pt-3 border-t border-line text-xs text-muted">
            Bookings logged: {recentBookings.length} · Commercial enquiries logged:{" "}
            {recentEnquiries.length}
          </div>
        </div>
      </section>
    </div>
  );
}
