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
      <div className="border-b border-[#3A3E40] pb-8">
        <p className="mono-label text-[#89917A]">Operational Control Centre &amp; Commercial Reporting</p>
        <h1 className="font-editorial text-4xl text-[#F4F4F0] mt-1">AVORRIA Admin</h1>
      </div>

      {/* COMMERCIAL REPORTING — COLLECTED VS PROJECTED */}
      <section className="space-y-4">
        <h2 className="mono-label text-[#89917A]">
          Commercial Reporting (Collected vs Projected Revenue Separated)
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Total Customers</p>
            <p className="text-3xl font-light text-[#F4F4F0] mt-2">{metrics.totalCustomers}</p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Active Registered Bikes</p>
            <p className="text-3xl font-light text-[#F4F4F0] mt-2">{metrics.activeRegisteredBikes}</p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Collected MRR / ARR</p>
            <p className="text-2xl font-mono text-[#F4F4F0] mt-2">
              {formatGBP(metrics.collectedMrrPence)} / {formatGBP(metrics.collectedArrPence)}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Collected Fleet Revenue</p>
            <p className="text-2xl font-mono text-[#89917A] mt-2">
              {formatGBP(metrics.collectedFleetRevenuePence)}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Projected Fleet Contracts</p>
            <p className="text-2xl font-mono text-[#F4F4F0] mt-2">
              {formatGBP(metrics.projectedFleetContractPence)}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Projected Booking Pipeline</p>
            <p className="text-2xl font-mono text-[#F4F4F0] mt-2">
              {formatGBP(metrics.projectedBookingPipelinePence)}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Paid / Free Memberships</p>
            <p className="text-2xl font-mono text-[#F4F4F0] mt-2">
              {metrics.activePaidMemberships} / {metrics.freeMemberships}
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Commercial Enquiries</p>
            <p className="text-3xl font-light text-[#F4F4F0] mt-2">
              {metrics.totalCommercialEnquiries}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <h2 className="mono-label text-[#89917A]">Create &amp; Publish Event</h2>
          <form onSubmit={handleCreateEvent} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Event Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                placeholder="Capacity"
                className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
              />
              <input
                type="number"
                required
                value={pricePence}
                onChange={(e) => setPricePence(Number(e.target.value))}
                placeholder="Price (pence)"
                className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#F4F4F0]">
              <input
                type="checkbox"
                checked={memberExclusive}
                onChange={(e) => setMemberExclusive(e.target.checked)}
                className="accent-[#89917A]"
              />
              Members-Exclusive Event
            </label>
            <textarea
              rows={3}
              required
              placeholder="Event description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
            />
            <button
              type="submit"
              className="bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Publish Event ({events.length} active)
            </button>
            {msg && <p className="text-xs text-[#89917A]">{msg}</p>}
          </form>
        </div>

        <div className="lg:col-span-6 border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <h2 className="mono-label text-[#89917A]">Security &amp; Operations Audit Log</h2>
          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-[#A7AAA5]">No audit events recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="border-b border-[#3A3E40] pb-2 flex justify-between gap-4">
                  <span className="text-[#F4F4F0]">
                    <span className="font-mono text-[#89917A]">{log.action}</span> · {log.entityType}:{" "}
                    {log.entityId}
                  </span>
                  <span className="text-[#A7AAA5] shrink-0">{log.actorRole}</span>
                </div>
              ))
            )}
          </div>
          <div className="pt-3 border-t border-[#3A3E40] text-xs text-[#A7AAA5]">
            Bookings logged: {recentBookings.length} · Commercial enquiries logged:{" "}
            {recentEnquiries.length}
          </div>
        </div>
      </section>
    </div>
  );
}
