"use client";

import { useState } from "react";
import {
  EngineeringJob,
  InventoryItem,
  PurchaseRequest,
  WorkshopResource,
} from "@/types/domain";
import { formatGBP } from "@/data/services";
import { AiOperationsBriefing } from "@/lib/operations/ai-ops";

export function OperationsCentreClient({
  initialJobs,
  resources,
  engineers,
  initialInventory,
  initialPurchaseRequests,
  aiBriefing,
}: {
  initialJobs: EngineeringJob[];
  resources: WorkshopResource[];
  engineers: Array<{ id: string; name: string; role: string }>;
  initialInventory: InventoryItem[];
  initialPurchaseRequests: PurchaseRequest[];
  aiBriefing: AiOperationsBriefing;
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [inventory, setInventory] = useState(initialInventory);
  const [purchaseRequests, setPurchaseRequests] = useState(initialPurchaseRequests);
  const [statusFilter, setStatusFilter] = useState("all");
  const [msg, setMsg] = useState<string | null>(null);

  // Schedule form
  const [schedJobId, setSchedJobId] = useState(initialJobs[0]?.id ?? "");
  const [schedEngineerId, setSchedEngineerId] = useState(engineers[0]?.id ?? "");
  const [schedResourceId, setSchedResourceId] = useState(resources[0]?.id ?? "");
  const [schedDate, setSchedDate] = useState("2026-12-24");
  const [schedWindow, setSchedWindow] = useState("morning");

  // Add SKU form
  const [sku, setSku] = useState("");
  const [mfg, setMfg] = useState("");
  const [desc, setDesc] = useState("");
  const [costPence, setCostPence] = useState(1200);
  const [sellPence, setSellPence] = useState(2500);
  const [stockQty, setStockQty] = useState(5);

  async function handleSchedule(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/operations/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "schedule",
        jobId: schedJobId,
        engineerId: schedEngineerId,
        resourceId: schedResourceId || undefined,
        scheduledDate: schedDate,
        scheduledWindow: schedWindow,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Scheduling failed.");
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === data.job.id ? data.job : j)));
    setMsg(`Scheduled ${data.job.jobReference} for ${schedDate} (${schedWindow}).`);
  }

  async function handleQualityReview(jobId: string, decision: "approved" | "rejected") {
    setMsg(null);
    const res = await fetch("/api/operations/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "quality_review",
        jobId,
        decision,
        comments: `Operations QC ${decision}`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "QC review failed.");
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === data.job.id ? data.job : j)));
    setMsg(`QC ${decision} for ${data.job.jobReference}.`);
  }

  async function handleAddSku(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/operations/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_item",
        sku,
        manufacturer: mfg,
        description: desc,
        category: "Service Parts",
        costPricePence: costPence,
        sellingPricePence: sellPence,
        physicalStock: stockQty,
        storageLocation: "Sprinter Unit 01",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setInventory((prev) => [...prev, data.item]);
      setSku("");
      setMfg("");
      setDesc("");
      setMsg(`SKU ${data.item.sku} added.`);
    } else {
      setMsg(data.error || "Unable to add SKU.");
    }
  }

  async function handlePoAction(purchaseRequestId: string, action: "approve_po" | "goods_received") {
    const res = await fetch("/api/operations/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, purchaseRequestId }),
    });
    const data = await res.json();
    if (res.ok) {
      setPurchaseRequests((prev) =>
        prev.map((p) => (p.id === purchaseRequestId ? data.purchaseRequest : p)),
      );
      setMsg(`Purchase request ${purchaseRequestId} updated (${action}).`);
    }
  }

  const filteredJobs = jobs.filter((j) => statusFilter === "all" || j.status === statusFilter);
  const bookedValue = jobs.reduce((s, j) => s + j.quotedLabourPence + j.travelFeePence, 0);
  const collectedValue = jobs.reduce((s, j) => s + j.collectedAmountPence, 0);
  const safetyExceptions = jobs.filter((j) => j.safetyFlagged).length;
  const qcPending = jobs.filter((j) => j.qcRequired && j.qcStatus === "pending").length;

  return (
    <div className="space-y-10">
      <div className="border-b border-line pb-6">
        <p className="mono-label text-accent">AVORRIA Internal Operating System</p>
        <h1 className="font-display text-4xl text-ink mt-1">Operations Centre</h1>
      </div>

      {msg && (
        <div className="rounded-card border border-accent bg-accent-fill/15 p-3 text-xs text-ink">
          {msg}
        </div>
      )}

      {/* TODAY'S OPERATIONS & COMMERCIAL KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-card border border-line bg-raised p-5">
          <p className="mono-label text-muted">Active Jobs</p>
          <p className="text-3xl font-light text-ink mt-2">{jobs.length}</p>
        </div>
        <div className="rounded-card border border-line bg-raised p-5">
          <p className="mono-label text-muted">QC Pending</p>
          <p className="text-3xl font-light text-accent mt-2">{qcPending}</p>
        </div>
        <div className="rounded-card border border-line bg-raised p-5">
          <p className="mono-label text-muted">Safety Exceptions</p>
          <p className="text-3xl font-light text-ink mt-2">{safetyExceptions}</p>
        </div>
        <div className="rounded-card border border-line bg-raised p-5">
          <p className="mono-label text-muted">Booked Job Value</p>
          <p className="text-2xl font-mono text-ink mt-2">{formatGBP(bookedValue)}</p>
        </div>
        <div className="rounded-card border border-line bg-raised p-5">
          <p className="mono-label text-muted">Collected Job Revenue</p>
          <p className="text-2xl font-mono text-accent mt-2">{formatGBP(collectedValue)}</p>
        </div>
      </div>

      {/* AI OPERATIONS ADVISORY */}
      <div className="rounded-card border border-line bg-raised p-6 space-y-2 text-xs">
        <p className="mono-label text-accent">AI Operations Assistant (Advisory Only)</p>
        {aiBriefing.suggestions.map((s) => (
          <p key={s} className="text-ink">· {s}</p>
        ))}
        {aiBriefing.riskFlags.map((r) => (
          <p key={r} className="text-accent">! {r}</p>
        ))}
        <p className="text-muted italic">{aiBriefing.disclaimer}</p>
      </div>

      {/* SCHEDULING & DISPATCH */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSchedule}
          className="rounded-card lg:col-span-5 border border-line bg-raised p-6 space-y-4"
        >
          <p className="mono-label text-accent">Workshop &amp; Mobile Resource Scheduling</p>
          <select
            value={schedJobId}
            onChange={(e) => setSchedJobId(e.target.value)}
            className="w-full border border-line bg-page px-3 py-2.5 text-xs text-ink"
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.jobReference} — {j.bikeLabel} ({j.status})
              </option>
            ))}
          </select>
          <select
            value={schedEngineerId}
            onChange={(e) => setSchedEngineerId(e.target.value)}
            className="w-full border border-line bg-page px-3 py-2.5 text-xs text-ink"
          >
            {engineers.map((eng) => (
              <option key={eng.id} value={eng.id}>
                {eng.name} ({eng.role})
              </option>
            ))}
          </select>
          <select
            value={schedResourceId}
            onChange={(e) => setSchedResourceId(e.target.value)}
            className="w-full border border-line bg-page px-3 py-2.5 text-xs text-ink"
          >
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.resourceType})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={schedDate}
              onChange={(e) => setSchedDate(e.target.value)}
              className="border border-line bg-page px-3 py-2.5 text-xs text-ink"
            />
            <select
              value={schedWindow}
              onChange={(e) => setSchedWindow(e.target.value)}
              className="border border-line bg-page px-3 py-2.5 text-xs text-ink"
            >
              <option value="morning">Morning</option>
              <option value="midday">Midday</option>
              <option value="afternoon">Afternoon</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-accent-fill py-3 mono-label text-on-fill font-medium hover:bg-invert"
          >
            Reserve Engineer &amp; Resource
          </button>
        </form>

        {/* JOB QUEUE & QC */}
        <div className="rounded-card lg:col-span-7 border border-line bg-raised p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="mono-label text-accent">Unified Engineering Job Queue</p>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-line bg-page px-3 py-1.5 text-xs text-ink"
            >
              <option value="all">All Statuses</option>
              <option value="request_received">Request Received</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="quality_inspection">Quality Inspection</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredJobs.map((j) => (
              <div key={j.id} className="rounded-card border border-line bg-page p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono text-accent">
                    {j.jobReference} · {j.status.toUpperCase()}
                  </span>
                  <span className="text-muted">
                    {j.scheduledDate ?? "Unscheduled"} · QC: {j.qcStatus}
                  </span>
                </div>
                <p className="text-sm text-ink">
                  {j.bikeLabel} — {j.serviceName} ({j.customerName})
                </p>
                {j.qcRequired && j.qcStatus === "pending" && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleQualityReview(j.id, "approved")}
                      className="bg-accent-fill px-3 py-1.5 mono-label text-on-fill font-medium"
                    >
                      Approve QC
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQualityReview(j.id, "rejected")}
                      className="border border-line px-3 py-1.5 mono-label text-muted"
                    >
                      Reject QC
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* PARTS INVENTORY & PURCHASE REQUESTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleAddSku}
          className="rounded-card lg:col-span-5 border border-line bg-raised p-6 space-y-3"
        >
          <p className="mono-label text-accent">Register Workshop Inventory SKU</p>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="SKU (e.g. SHM-L05A)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="border border-line bg-page px-3 py-2 text-xs text-ink"
            />
            <input
              type="text"
              required
              placeholder="Manufacturer"
              value={mfg}
              onChange={(e) => setMfg(e.target.value)}
              className="border border-line bg-page px-3 py-2 text-xs text-ink"
            />
          </div>
          <input
            type="text"
            required
            placeholder="Part Description"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="w-full border border-line bg-page px-3 py-2 text-xs text-ink"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              value={costPence}
              onChange={(e) => setCostPence(Number(e.target.value))}
              placeholder="Cost (p)"
              className="border border-line bg-page px-3 py-2 text-xs text-ink"
            />
            <input
              type="number"
              value={sellPence}
              onChange={(e) => setSellPence(Number(e.target.value))}
              placeholder="Sell (p)"
              className="border border-line bg-page px-3 py-2 text-xs text-ink"
            />
            <input
              type="number"
              value={stockQty}
              onChange={(e) => setStockQty(Number(e.target.value))}
              placeholder="Stock"
              className="border border-line bg-page px-3 py-2 text-xs text-ink"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-accent-fill py-2.5 mono-label text-on-fill font-medium"
          >
            Add Inventory SKU
          </button>
        </form>

        <div className="rounded-card lg:col-span-7 border border-line bg-raised p-6 space-y-4">
          <p className="mono-label text-accent">
            Inventory ({inventory.length} SKUs) &amp; Purchase Requests ({purchaseRequests.length})
          </p>
          {inventory.map((item) => (
            <div key={item.id} className="flex justify-between text-xs border-b border-line pb-2">
              <span className="text-ink">
                {item.sku} · {item.manufacturer} {item.description}
              </span>
              <span className="font-mono text-accent">
                Stock: {item.physicalStock} · {formatGBP(item.sellingPricePence)}
              </span>
            </div>
          ))}
          {purchaseRequests.map((pr) => (
            <div key={pr.id} className="flex items-center justify-between text-xs border-b border-line pb-2">
              <span className="text-muted">
                PO {pr.id}: {pr.sku} ×{pr.quantity} ({pr.status})
              </span>
              <div className="flex gap-2">
                {pr.status === "pending_approval" && (
                  <button
                    type="button"
                    onClick={() => handlePoAction(pr.id, "approve_po")}
                    className="border border-accent px-2.5 py-1 mono-label text-accent"
                  >
                    Approve PO
                  </button>
                )}
                {pr.status === "approved" && (
                  <button
                    type="button"
                    onClick={() => handlePoAction(pr.id, "goods_received")}
                    className="bg-accent-fill px-2.5 py-1 mono-label text-on-fill"
                  >
                    Goods Received
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
