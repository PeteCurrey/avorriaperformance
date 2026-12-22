"use client";

import { useState } from "react";
import { ComponentCategory, MaintenanceScheduleItem, PassportComponentItem } from "@/types/domain";

const COMPONENT_CATEGORIES: ComponentCategory[] = [
  "Frame",
  "Fork",
  "Rear shock",
  "Wheels",
  "Tyres",
  "Drivetrain",
  "Chain",
  "Cassette",
  "Chainring",
  "Cranks",
  "Brakes",
  "Brake pads",
  "Rotors",
  "Handlebars",
  "Stem",
  "Dropper post",
  "Saddle",
  "Pedals",
  "Motor",
  "Battery",
  "Other accessories",
];

export function PassportInteractiveSection({
  passportId,
  canEdit,
  initialComponents,
  initialSchedules,
  pendingTransferForUser,
}: {
  passportId: string;
  canEdit: boolean;
  initialComponents: PassportComponentItem[];
  initialSchedules: MaintenanceScheduleItem[];
  pendingTransferForUser: boolean;
}) {
  const [components, setComponents] = useState(initialComponents);
  const [schedules, setSchedules] = useState(initialSchedules);

  const [category, setCategory] = useState<string>("Drivetrain");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [specification, setSpecification] = useState("");
  const [installedDate, setInstalledDate] = useState("2026-12-22");
  const [serviceIntervalLabel, setServiceIntervalLabel] = useState("");

  const [mntTitle, setMntTitle] = useState("");
  const [mntType, setMntType] = useState<
    "time_based" | "usage_based" | "service_specific" | "technician_recommended"
  >("time_based");
  const [mntDueDate, setMntDueDate] = useState("2027-06-01");
  const [mntNote, setMntNote] = useState("Configurable default interval");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleAddComponent(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    const res = await fetch(`/api/passports/${passportId}/components`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        manufacturer,
        model,
        specification,
        installedDate,
        serviceIntervalLabel,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setComponents((prev) => [...prev, data.component]);
      setManufacturer("");
      setModel("");
      setSpecification("");
      setStatusMessage("Component added to Bike Passport.");
    } else {
      setStatusMessage(data.error || "Unable to add component.");
    }
  }

  async function handleAddSchedule(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    const res = await fetch(`/api/passports/${passportId}/maintenance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: mntTitle,
        intervalType: mntType,
        nextDueDate: mntDueDate,
        sourceNote: mntNote,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSchedules((prev) => [...prev, data.schedule]);
      setMntTitle("");
      setStatusMessage("Maintenance interval logged.");
    } else {
      setStatusMessage(data.error || "Unable to add schedule.");
    }
  }

  async function handleAcceptTransfer() {
    const res = await fetch(`/api/passports/${passportId}/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "accept" }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusMessage("Ownership transfer accepted! Reloading passport...");
      window.location.reload();
    } else {
      setStatusMessage(data.error || "Transfer acceptance failed.");
    }
  }

  return (
    <div className="space-y-10">
      {pendingTransferForUser && (
        <div className="border border-[#89917A] bg-[#161819] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="mono-label text-[#89917A]">Pending Ownership Transfer</p>
            <p className="text-sm text-[#F4F4F0] mt-1">
              This bicycle has a pending ownership transfer addressed to your account email.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAcceptTransfer}
            className="bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] shrink-0"
          >
            Consent &amp; Accept Ownership
          </button>
        </div>
      )}

      {statusMessage && (
        <div className="border border-[#89917A] bg-[#89917A]/15 p-3 text-xs text-[#F4F4F0]">
          {statusMessage}
        </div>
      )}

      {/* COMPONENT INVENTORY */}
      <div className="space-y-5">
        <h2 className="mono-label text-[#89917A]">
          Component Inventory ({components.length})
        </h2>

        {components.length === 0 ? (
          <p className="text-sm text-[#A7AAA5]">No components catalogued yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {components.map((c) => (
              <div key={c.id} className="border border-[#3A3E40] bg-[#202324] p-4 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="mono-label text-[#89917A]">{c.category}</span>
                  <span className="mono-label text-[#A7AAA5]">{c.wearStatus}</span>
                </div>
                <p className="text-sm text-[#F4F4F0]">{c.name}</p>
                {c.specification && <p className="text-xs text-[#A7AAA5]">{c.specification}</p>}
                <p className="text-[11px] text-[#A7AAA5]">
                  Installed: {c.installedDate}
                  {c.serviceIntervalLabel ? ` · Interval: ${c.serviceIntervalLabel}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}

        {canEdit && (
          <form
            onSubmit={handleAddComponent}
            className="border border-[#3A3E40] bg-[#202324] p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            >
              {COMPONENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Manufacturer (e.g. Shimano)"
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <input
              type="text"
              required
              placeholder="Model (e.g. Ultegra R8100)"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <input
              type="text"
              placeholder="Specification (e.g. 52/36T, 172.5mm)"
              value={specification}
              onChange={(e) => setSpecification(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <input
              type="date"
              required
              value={installedDate}
              onChange={(e) => setInstalledDate(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <input
              type="text"
              placeholder="Service interval (e.g. 50 hrs / 6 mos)"
              value={serviceIntervalLabel}
              onChange={(e) => setServiceIntervalLabel(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <button
              type="submit"
              className="sm:col-span-3 bg-[#89917A] py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Add Component to Inventory
            </button>
          </form>
        )}
      </div>

      {/* MAINTENANCE SCHEDULES */}
      <div className="space-y-5 pt-4 border-t border-[#3A3E40]">
        <h2 className="mono-label text-[#89917A]">
          Maintenance Intelligence Schedule ({schedules.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {schedules.map((s) => (
            <div key={s.id} className="border border-[#3A3E40] bg-[#202324] p-4 space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="mono-label text-[#89917A]">{s.intervalType.replace("_", " ")}</span>
                <span className="mono-label text-[#F4F4F0]">{s.status.toUpperCase()}</span>
              </div>
              <p className="text-sm text-[#F4F4F0]">{s.title}</p>
              <p className="text-xs text-[#A7AAA5]">
                Due: <span className="font-mono text-[#F4F4F0]">{s.nextDueDate}</span> · {s.sourceNote}
              </p>
            </div>
          ))}
        </div>

        {canEdit && (
          <form
            onSubmit={handleAddSchedule}
            className="border border-[#3A3E40] bg-[#202324] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Schedule item (e.g. Fork lower-leg)"
              value={mntTitle}
              onChange={(e) => setMntTitle(e.target.value)}
              className="sm:col-span-2 border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <select
              value={mntType}
              onChange={(e) =>
                setMntType(
                  e.target.value as
                    | "time_based"
                    | "usage_based"
                    | "service_specific"
                    | "technician_recommended",
                )
              }
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            >
              <option value="time_based">Time-based</option>
              <option value="usage_based">Usage-based</option>
              <option value="service_specific">Service-specific</option>
              <option value="technician_recommended">Technician-recommended</option>
            </select>
            <input
              type="date"
              required
              value={mntDueDate}
              onChange={(e) => setMntDueDate(e.target.value)}
              className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <input
              type="text"
              required
              placeholder="Source / interval note"
              value={mntNote}
              onChange={(e) => setMntNote(e.target.value)}
              className="sm:col-span-3 border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
            />
            <button
              type="submit"
              className="bg-[#89917A] py-2 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              Add Interval
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
