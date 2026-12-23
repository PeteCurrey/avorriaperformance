"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, AlertTriangle, Upload, Bell } from "lucide-react";
import {
  DigitalBikePassport,
  FleetContract,
  FleetDefectReport,
  FleetLocation,
  FleetNotification,
  FleetOrganisation,
  FleetServiceRequest,
  OrganisationMember,
  OrganisationMemberRole,
} from "@/types/domain";
import { formatGBP } from "@/data/services";
import { PassportQrCode } from "@/components/passport/PassportQrCode";
import { FleetAiBriefing } from "@/lib/fleet/ai-fleet";

type FleetTab =
  | "overview"
  | "my-fleet"
  | "maintenance"
  | "service-requests"
  | "locations"
  | "contracts"
  | "reports"
  | "users-settings";

const TABS: Array<{ id: FleetTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "my-fleet", label: "My Fleet" },
  { id: "maintenance", label: "Maintenance" },
  { id: "service-requests", label: "Service Requests" },
  { id: "locations", label: "Locations" },
  { id: "contracts", label: "Contracts" },
  { id: "reports", label: "Reports" },
  { id: "users-settings", label: "Users & Settings" },
];

export function FleetDashboardClient({
  fleet,
  memberRole,
  initialBikes,
  initialDefects,
  initialLocations,
  initialContracts,
  initialRequests,
  initialMembers,
  initialNotifications,
}: {
  fleet: FleetOrganisation;
  memberRole: OrganisationMemberRole | "admin";
  initialBikes: DigitalBikePassport[];
  initialDefects: FleetDefectReport[];
  initialLocations: FleetLocation[];
  initialContracts: FleetContract[];
  initialRequests: FleetServiceRequest[];
  initialMembers: OrganisationMember[];
  initialNotifications: FleetNotification[];
}) {
  const [tab, setTab] = useState<FleetTab>("overview");
  const [bikes, setBikes] = useState(initialBikes);
  const [defects, setDefects] = useState(initialDefects);
  const [locations, setLocations] = useState(initialLocations);
  const [contracts] = useState(initialContracts);
  const [requests, setRequests] = useState(initialRequests);
  const [members, setMembers] = useState(initialMembers);
  const [notifications] = useState(initialNotifications);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Defect form
  const [passportId, setPassportId] = useState(initialBikes[0]?.passportId ?? "");
  const [severity, setSeverity] = useState<"low" | "medium" | "critical_grounded">("medium");
  const [description, setDescription] = useState("");
  const [downtimeHours, setDowntimeHours] = useState(2);

  // CSV Bulk Import
  const [csvText, setCsvText] = useState(
    "assetCode,make,model,year,bicycleType,frameSize,serialNumber,locationName,department\nPTH-GRV-02,Specialized,Diverge Comp,2026,gravel,56cm,WSBC-2026-8811,Hope Valley Hub,Rental",
  );
  const [csvPreviewCount, setCsvPreviewCount] = useState<number | null>(null);
  const [csvErrors, setCsvErrors] = useState<Array<{ rowNumber: number; error: string }>>([]);

  // Service Request
  const [selectedReqBikes, setSelectedReqBikes] = useState<string[]>(
    initialBikes[0] ? [initialBikes[0].passportId] : [],
  );
  const [reqType, setReqType] = useState<FleetServiceRequest["requestType"]>("grouped_service");
  const [reqServiceSlug, setReqServiceSlug] = useState("essential-service");
  const [reqDate, setReqDate] = useState("2027-01-15");
  const [useContractEntitlement, setUseContractEntitlement] = useState(true);

  // Locations
  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locPostcode, setLocPostcode] = useState("");
  const [transferBikeId, setTransferBikeId] = useState(initialBikes[0]?.passportId ?? "");
  const [transferToLocId, setTransferToLocId] = useState(initialLocations[0]?.id ?? "");

  // Fleet AI
  const [aiBriefing, setAiBriefing] = useState<FleetAiBriefing | null>(null);

  // Member add
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<OrganisationMemberRole>("fleet_manager");

  async function handleReportDefect(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/fleet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "report_defect",
        passportId,
        severity,
        description,
        downtimeHours,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setDefects((prev) => [data.defect, ...prev]);
      setDescription("");
      setStatusMsg("Defect logged.");
    }
  }

  async function handleCsvPreview() {
    setCsvErrors([]);
    const res = await fetch("/api/fleet/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "preview", csvText }),
    });
    const data = await res.json();
    if (data.preview) {
      setCsvPreviewCount(data.preview.validRows.length);
      setCsvErrors(data.preview.errors);
    }
  }

  async function handleCsvCommit() {
    setCsvErrors([]);
    const res = await fetch("/api/fleet/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "commit", csvText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCsvErrors(data.errors ?? [{ rowNumber: 0, error: data.error }]);
      return;
    }
    setBikes((prev) => [...data.createdPassports, ...prev]);
    setCsvPreviewCount(null);
    setStatusMsg(`Imported ${data.importedCount} bicycle(s) with permanent Bike Passports.`);
  }

  async function handleSubmitServiceRequest(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch("/api/fleet/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestType: reqType,
        passportIds: selectedReqBikes,
        serviceSlug: reqServiceSlug,
        preferredDate: reqDate,
        useContractEntitlement,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error || "Unable to submit service request.");
      return;
    }
    setRequests((prev) => [data.request, ...prev]);
    setStatusMsg(`Service request ${data.request.id} submitted for AVORRIA dispatch review.`);
  }

  async function handleCreateLocation(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/fleet/locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_location",
        name: locName,
        address: locAddress,
        postcode: locPostcode,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setLocations((prev) => [...prev, data.location]);
      setLocName("");
      setLocAddress("");
      setLocPostcode("");
      setStatusMsg(`Location added (${data.coverage?.message ?? "Coverage checked"}).`);
    }
  }

  async function handleTransferAsset(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/fleet/locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "transfer_asset",
        passportId: transferBikeId,
        toLocationId: transferToLocId,
      }),
    });
    if (res.ok) {
      setBikes((prev) =>
        prev.map((b) =>
          b.passportId === transferBikeId ? { ...b, fleetLocationId: transferToLocId } : b,
        ),
      );
      setStatusMsg(`Asset ${transferBikeId} transferred; Bike Passport preserved.`);
    }
  }

  async function handleRunFleetAi() {
    const res = await fetch("/api/fleet/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (res.ok) setAiBriefing(data.briefing);
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/fleet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_member",
        userEmail: newMemberEmail,
        userName: newMemberName,
        role: newMemberRole,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMembers((prev) => [...prev, data.member]);
      setNewMemberEmail("");
      setNewMemberName("");
    } else {
      setStatusMsg(data.error || "Unable to add user.");
    }
  }

  function downloadCsv() {
    const header = "AssetCode,PassportId,Make,Model,Status,FleetStatus,NextServiceDate\n";
    const rows = bikes
      .map(
        (b) =>
          `${b.fleetAssetCode ?? ""},${b.passportId},${b.make},${b.model},${b.maintenanceStatus},${b.fleetStatus ?? "active"},${b.nextRecommendedServiceDate}`,
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fleet.id}-fleet-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredBikes = bikes.filter((b) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      b.passportId.toLowerCase().includes(q) ||
      (b.fleetAssetCode ?? "").toLowerCase().includes(q) ||
      b.make.toLowerCase().includes(q) ||
      b.model.toLowerCase().includes(q)
    );
  });

  const totalDowntime = defects.reduce((sum, d) => sum + d.downtimeHours, 0);

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="mono-label text-accent">
            B2B Fleet Management Portal · Role: {memberRole}
          </p>
          <h1 className="font-display text-4xl text-ink mt-1">{fleet.name}</h1>
          <p className="text-xs text-muted mt-1">
            {fleet.businessType ?? "Commercial Fleet"} · {locations.length} Active Locations
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCsv}
          className="inline-flex items-center gap-2 bg-accent-fill px-5 py-3 mono-label text-on-fill font-medium hover:bg-invert"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export Fleet CSV
        </button>
      </div>

      {/* 8-SECTION PORTAL NAVIGATION */}
      <nav aria-label="Fleet portal sections" className="flex flex-wrap gap-2 border-b border-line pb-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 mono-label border transition-colors ${
              tab === t.id
                ? "border-accent bg-accent-fill text-on-fill font-medium"
                : "border-line bg-raised text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {statusMsg && (
        <div className="rounded-card border border-accent bg-accent-fill/15 p-3 text-xs text-ink">
          {statusMsg}
        </div>
      )}

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-card border border-line bg-raised p-6">
              <p className="mono-label text-muted">Total Fleet Assets</p>
              <p className="text-3xl font-light text-ink mt-2">{bikes.length}</p>
            </div>
            <div className="rounded-card border border-line bg-raised p-6">
              <p className="mono-label text-muted">Bikes Requiring Attention</p>
              <p className="text-3xl font-light text-accent mt-2">
                {bikes.filter((b) => b.maintenanceStatus !== "optimal").length}
              </p>
            </div>
            <div className="rounded-card border border-line bg-raised p-6">
              <p className="mono-label text-muted">Open Service Requests</p>
              <p className="text-3xl font-light text-ink mt-2">{requests.length}</p>
            </div>
            <div className="rounded-card border border-line bg-raised p-6">
              <p className="mono-label text-muted">Collected Spend / Contract</p>
              <p className="text-xl font-mono text-ink mt-2">
                {formatGBP(fleet.collectedSpendPence)} / {formatGBP(fleet.annualContractPence)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="rounded-card lg:col-span-7 border border-line bg-raised p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="mono-label text-accent">Fleet AI Intelligence Briefing</p>
                <button
                  type="button"
                  onClick={handleRunFleetAi}
                  className="bg-accent-fill px-4 py-2 mono-label text-on-fill font-medium hover:bg-invert"
                >
                  Generate Fleet Briefing
                </button>
              </div>
              {aiBriefing ? (
                <div className="space-y-3 text-xs">
                  <div>
                    <p className="mono-label text-accent mb-1">Verified Fleet Facts</p>
                    {aiBriefing.verifiedFleetFacts.map((f) => (
                      <p key={f} className="text-ink">· {f}</p>
                    ))}
                  </div>
                  <div>
                    <p className="mono-label text-muted mb-1">Estimated Workload Forecasts</p>
                    {aiBriefing.estimatedWorkloadForecasts.map((f) => (
                      <p key={f} className="text-muted">· {f}</p>
                    ))}
                  </div>
                  <p className="text-muted italic pt-1">{aiBriefing.disclaimer}</p>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  Run an organisation-scoped AI briefing to inspect overdue assets, location load
                  and estimated workshop hours.
                </p>
              )}
            </div>

            <div className="rounded-card lg:col-span-5 border border-line bg-raised p-6 space-y-3">
              <p className="mono-label text-accent flex items-center gap-2">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" /> Operational Notifications
              </p>
              {notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="border-b border-line pb-2 text-xs">
                  <span className="mono-label text-accent">{n.eventType}</span>
                  <p className="text-ink mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MY FLEET & BULK CSV IMPORT */}
      {tab === "my-fleet" && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <input
              type="text"
              placeholder="Search by Asset Code, Passport ID, Make or Model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 border border-line bg-raised px-4 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredBikes.map((b) => (
              <div
                key={b.passportId}
                className="rounded-card border border-line bg-raised p-6 flex flex-col sm:flex-row justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="mono-label text-accent">
                    {b.fleetAssetCode ?? b.passportId} · {(b.fleetStatus ?? "active").toUpperCase()}
                  </span>
                  <h3 className="text-xl font-light text-ink">
                    {b.year} {b.make} {b.model}
                  </h3>
                  <p className="text-xs text-muted">
                    Condition: {b.maintenanceStatus} · Next Service: {b.nextRecommendedServiceDate}
                  </p>
                  <Link
                    href={`/passport/${b.passportId}`}
                    className="inline-block mono-label text-accent hover:text-ink pt-1"
                  >
                    Open Bike Passport →
                  </Link>
                </div>
                <PassportQrCode passportId={b.passportId} />
              </div>
            ))}
          </div>

          {/* CSV BULK ONBOARDING */}
          <div className="rounded-card border border-line bg-raised p-6 space-y-4">
            <p className="mono-label text-accent flex items-center gap-2">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" /> Bulk Fleet CSV Onboarding
            </p>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full border border-line bg-page p-3 font-mono text-xs text-ink"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCsvPreview}
                className="border border-accent px-4 py-2 mono-label text-accent"
              >
                Preview &amp; Validate CSV
              </button>
              <button
                type="button"
                onClick={handleCsvCommit}
                className="bg-accent-fill px-5 py-2 mono-label text-on-fill font-medium hover:bg-invert"
              >
                Commit Import &amp; Generate Passports
              </button>
            </div>
            {csvPreviewCount !== null && (
              <p className="text-xs text-ink">
                Preview ready: {csvPreviewCount} valid row(s) detected.
              </p>
            )}
            {csvErrors.map((err, i) => (
              <p key={i} className="text-xs text-accent">
                Row {err.rowNumber}: {err.error}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* MAINTENANCE & DEFECTS */}
      {tab === "maintenance" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6">
            <form
              onSubmit={handleReportDefect}
              className="rounded-card border border-line bg-raised p-6 space-y-4"
            >
              <h2 className="mono-label text-accent">Report Fleet Defect</h2>
              <select
                value={passportId}
                onChange={(e) => setPassportId(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
              >
                {bikes.map((b) => (
                  <option key={b.passportId} value={b.passportId}>
                    {b.fleetAssetCode ?? b.passportId} — {b.make} {b.model}
                  </option>
                ))}
              </select>
              <select
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as "low" | "medium" | "critical_grounded")
                }
                className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
              >
                <option value="low">Low — Monitor</option>
                <option value="medium">Medium — Schedule Service</option>
                <option value="critical_grounded">Critical — Asset Grounded</option>
              </select>
              <input
                type="number"
                min={0}
                value={downtimeHours}
                onChange={(e) => setDowntimeHours(Number(e.target.value))}
                className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
              <textarea
                rows={3}
                required
                placeholder="Describe defect..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
              />
              <button
                type="submit"
                className="w-full bg-accent-fill py-3 mono-label text-on-fill font-medium hover:bg-invert"
              >
                Log Defect
              </button>
            </form>
          </div>

          <div className="rounded-card lg:col-span-6 border border-line bg-raised p-6 space-y-3">
            <h3 className="mono-label text-muted">Recent Defect Log ({totalDowntime}h downtime)</h3>
            {defects.map((d) => (
              <div key={d.id} className="border-b border-line pb-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono text-accent flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {d.passportId} ({d.severity})
                  </span>
                  <span className="text-muted">{d.downtimeHours}h</span>
                </div>
                <p className="text-ink">{d.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SERVICE REQUESTS */}
      {tab === "service-requests" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSubmitServiceRequest}
            className="rounded-card lg:col-span-6 border border-line bg-raised p-6 space-y-4"
          >
            <h2 className="mono-label text-accent">Submit Individual or Grouped Service Request</h2>
            <select
              value={reqType}
              onChange={(e) => setReqType(e.target.value as FleetServiceRequest["requestType"])}
              className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
            >
              <option value="single_inspection">Single Inspection</option>
              <option value="individual_service">Individual Service</option>
              <option value="grouped_service">Grouped Multi-Bike Service</option>
              <option value="recurring_programme">Recurring Maintenance Programme</option>
            </select>
            <select
              value={reqServiceSlug}
              onChange={(e) => setReqServiceSlug(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
            >
              <option value="essential-check">Essential Check</option>
              <option value="essential-service">Essential Service</option>
              <option value="complete-service">Complete Service</option>
              <option value="e-bike">E-Bike Mechanical &amp; Safety Care</option>
            </select>
            <input
              type="date"
              value={reqDate}
              onChange={(e) => setReqDate(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2.5 text-sm text-ink"
            />
            <div className="space-y-1">
              <p className="mono-label text-muted">Select Fleet Bicycles</p>
              {bikes.map((b) => (
                <label key={b.passportId} className="flex items-center gap-2 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={selectedReqBikes.includes(b.passportId)}
                    onChange={(e) =>
                      setSelectedReqBikes((prev) =>
                        e.target.checked
                          ? [...prev, b.passportId]
                          : prev.filter((id) => id !== b.passportId),
                      )
                    }
                    className="accent-accent"
                  />
                  {b.fleetAssetCode ?? b.passportId} — {b.make} {b.model}
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={useContractEntitlement}
                onChange={(e) => setUseContractEntitlement(e.target.checked)}
                className="accent-accent"
              />
              Redeem included visits from active Fleet Contract
            </label>
            <button
              type="submit"
              className="w-full bg-accent-fill py-3 mono-label text-on-fill font-medium hover:bg-invert"
            >
              Submit Service Request
            </button>
          </form>

          <div className="rounded-card lg:col-span-6 border border-line bg-raised p-6 space-y-3">
            <p className="mono-label text-accent">Submitted Service Requests ({requests.length})</p>
            {requests.map((r) => (
              <div key={r.id} className="border-b border-line pb-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono text-accent">{r.id} · {r.requestType}</span>
                  <span className="text-ink">{r.status}</span>
                </div>
                <p className="text-muted">
                  {r.passportIds.length} bike(s) · {r.serviceSlug} · Preferred: {r.preferredDate}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LOCATIONS */}
      {tab === "locations" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {locations.map((loc) => (
              <div key={loc.id} className="rounded-card border border-line bg-raised p-6 space-y-1">
                <span className="mono-label text-accent">{loc.postcode}</span>
                <h3 className="text-xl font-light text-ink">{loc.name}</h3>
                <p className="text-xs text-muted">{loc.address}</p>
                <p className="text-xs text-ink pt-1">
                  Assigned Bikes: {bikes.filter((b) => b.fleetLocationId === loc.id).length}
                </p>
              </div>
            ))}
          </div>
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleCreateLocation}
              className="rounded-card border border-line bg-raised p-6 space-y-3"
            >
              <p className="mono-label text-accent">Add Operational Location</p>
              <input
                type="text"
                required
                placeholder="Location Name"
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
              />
              <input
                type="text"
                required
                placeholder="Address"
                value={locAddress}
                onChange={(e) => setLocAddress(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
              />
              <input
                type="text"
                required
                placeholder="UK Postcode (checks AVORRIA zone)"
                value={locPostcode}
                onChange={(e) => setLocPostcode(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
              />
              <button
                type="submit"
                className="w-full bg-accent-fill py-2.5 mono-label text-on-fill font-medium"
              >
                Add Location
              </button>
            </form>

            <form
              onSubmit={handleTransferAsset}
              className="rounded-card border border-line bg-raised p-6 space-y-3"
            >
              <p className="mono-label text-accent">Transfer Bike Between Locations</p>
              <select
                value={transferBikeId}
                onChange={(e) => setTransferBikeId(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
              >
                {bikes.map((b) => (
                  <option key={b.passportId} value={b.passportId}>
                    {b.fleetAssetCode ?? b.passportId}
                  </option>
                ))}
              </select>
              <select
                value={transferToLocId}
                onChange={(e) => setTransferToLocId(e.target.value)}
                className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.postcode})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full border border-accent py-2.5 mono-label text-accent"
              >
                Transfer Asset (Preserve Passport)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CONTRACTS */}
      {tab === "contracts" && (
        <div className="space-y-4">
          {contracts.map((c) => (
            <div key={c.id} className="rounded-card border border-line bg-raised p-7 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="mono-label text-accent">
                  {c.contractReference} · {c.structure.replace("_", " ")}
                </span>
                <span className="mono-label text-ink">{c.status.toUpperCase()}</span>
              </div>
              <p className="text-2xl font-light text-ink">
                {formatGBP(c.agreedPricePence)} / {c.billingFrequency} ({c.contractedBikeQuantity} bikes)
              </p>
              <p className="text-xs text-muted">
                Entitlements: {c.includedVisitsUsed} / {c.includedVisitsTotal} visits used ·{" "}
                {c.labourDiscountPercent}% additional labour discount · Renewal: {c.renewalDate}
              </p>
              <p className="text-xs text-ink">SLA: {c.slaSummary}</p>
              <p className="text-xs text-muted">Exclusions: {c.exclusions}</p>
            </div>
          ))}
        </div>
      )}

      {/* REPORTS */}
      {tab === "reports" && (
        <div className="rounded-card border border-line bg-raised p-7 space-y-4">
          <p className="mono-label text-accent">Fleet Condition &amp; Compliance Summary</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="rounded-card border border-line bg-page p-4">
              <p className="text-muted">Optimal Condition</p>
              <p className="font-mono text-xl text-ink">
                {bikes.filter((b) => b.maintenanceStatus === "optimal").length} / {bikes.length}
              </p>
            </div>
            <div className="rounded-card border border-line bg-page p-4">
              <p className="text-muted">Logged Downtime</p>
              <p className="font-mono text-xl text-ink">{totalDowntime} hrs</p>
            </div>
            <div className="rounded-card border border-line bg-page p-4">
              <p className="text-muted">Collected Expenditure</p>
              <p className="font-mono text-xl text-accent">
                {formatGBP(fleet.collectedSpendPence)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* USERS & SETTINGS */}
      {tab === "users-settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="rounded-card lg:col-span-6 border border-line bg-raised p-6 space-y-3">
            <p className="mono-label text-accent">Organisation Members ({members.length})</p>
            {members.map((m) => (
              <div key={m.id} className="border-b border-line pb-2 flex justify-between text-xs">
                <span className="text-ink">
                  {m.userName} ({m.userEmail})
                </span>
                <span className="mono-label text-accent">{m.role}</span>
              </div>
            ))}
          </div>
          <form
            onSubmit={handleAddMember}
            className="rounded-card lg:col-span-6 border border-line bg-raised p-6 space-y-3"
          >
            <p className="mono-label text-accent">Add Organisation User</p>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={newMemberEmail}
              onChange={(e) => setNewMemberEmail(e.target.value)}
              className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
            />
            <select
              value={newMemberRole}
              onChange={(e) => setNewMemberRole(e.target.value as OrganisationMemberRole)}
              className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
            >
              <option value="fleet_manager">Fleet Manager</option>
              <option value="operations_manager">Operations Manager</option>
              <option value="read_only">Read-Only User</option>
              <option value="owner">Organisation Owner</option>
            </select>
            <button
              type="submit"
              className="w-full bg-accent-fill py-2.5 mono-label text-on-fill font-medium"
            >
              Add User
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
