"use client";

import { useState } from "react";
import Link from "next/link";
import { EngineeringJob, InspectionOutcome } from "@/types/domain";

export function EngineerPortalClient({
  technicianName,
  initialJobs,
}: {
  technicianName: string;
  initialJobs: EngineeringJob[];
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [varReason, setVarReason] = useState("");
  const [varDesc, setVarDesc] = useState("");
  const [varPartsPence, setVarPartsPence] = useState(2500);
  const [varLabourPence, setVarLabourPence] = useState(1500);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function callOps(payload: Record<string, unknown>) {
    setFeedback(null);
    const res = await fetch("/api/operations/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Action failed.");
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === data.job.id ? data.job : j)));
    setFeedback(`Job ${data.job.jobReference} updated (${data.job.status}).`);
  }

  async function handleVariation(jobId: string) {
    setFeedback(null);
    const res = await fetch("/api/operations/variations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request",
        jobId,
        reason: varReason,
        description: varDesc,
        partsPence: varPartsPence,
        labourPence: varLabourPence,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || "Variation request failed.");
      return;
    }
    setJobs((prev) => prev.map((j) => (j.id === data.job.id ? data.job : j)));
    setVarReason("");
    setVarDesc("");
    setFeedback("Additional work variation sent to customer for approval.");
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="mono-label text-accent">Mobile Engineer Workspace</p>
          <h1 className="font-display text-3xl sm:text-4xl text-ink mt-1">
            {technicianName}
          </h1>
          <p className="text-xs text-muted mt-1">
            Assigned Digital Job Cards, Inspections, Variations &amp; Passport Completion.
          </p>
        </div>
        <Link
          href="/ai-bike-doctor"
          className="border border-accent px-5 py-3 mono-label text-accent text-center"
        >
          AI Workshop Assistant
        </Link>
      </div>

      {feedback && (
        <div className="rounded-card border border-accent bg-accent-fill/15 p-4 text-sm text-ink">
          {feedback}
        </div>
      )}

      <div className="space-y-8">
        {jobs.map((job) => (
          <div key={job.id} className="rounded-card border border-line bg-raised p-5 sm:p-7 space-y-6">
            <div className="border-b border-line pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="mono-label text-accent">
                  {job.jobReference} · {job.status.replace(/_/g, " ").toUpperCase()}
                </span>
                <h2 className="text-2xl font-light text-ink mt-1">{job.bikeLabel}</h2>
                <p className="text-xs text-muted">
                  {job.serviceName} · {job.customerName} · {job.locationAddress} ({job.postcode ?? ""})
                </p>
              </div>
              {job.passportId && (
                <Link
                  href={`/passport/${job.passportId}`}
                  className="border border-line px-4 py-2.5 mono-label text-ink text-center"
                >
                  Passport {job.passportId}
                </Link>
              )}
            </div>

            {/* LARGE MOBILE-FIRST WORKFLOW CONTROLS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {job.status === "assigned" && (
                <button
                  type="button"
                  onClick={() =>
                    callOps({
                      action: "transition",
                      jobId: job.id,
                      toStatus: "in_progress",
                      reason: "Engineer started work on site",
                    })
                  }
                  className="bg-accent-fill py-3.5 px-4 mono-label text-on-fill font-medium"
                >
                  Start Job
                </button>
              )}
              {job.status === "in_progress" && (
                <button
                  type="button"
                  onClick={() =>
                    callOps({
                      action: "transition",
                      jobId: job.id,
                      toStatus: "awaiting_parts",
                      reason: "Paused awaiting parts",
                    })
                  }
                  className="border border-line py-3.5 px-4 mono-label text-ink"
                >
                  Pause (Parts)
                </button>
              )}
              {job.status === "in_progress" && (
                <button
                  type="button"
                  onClick={() =>
                    callOps({
                      action: "transition",
                      jobId: job.id,
                      toStatus: "quality_inspection",
                      reason: "Submitted for Quality Control",
                    })
                  }
                  className="border border-accent py-3.5 px-4 mono-label text-accent"
                >
                  Submit for QC
                </button>
              )}
              {job.status !== "completed" && job.status !== "closed" && (
                <button
                  type="button"
                  onClick={() => callOps({ action: "complete_job", jobId: job.id })}
                  className="bg-accent-fill py-3.5 px-4 mono-label text-on-fill font-medium"
                >
                  Complete &amp; Update Passport
                </button>
              )}
            </div>

            {/* STRUCTURED INSPECTIONS */}
            <div className="space-y-3">
              <p className="mono-label text-accent">
                Inspection Checklist (Explicit Outcome Required)
              </p>
              {job.inspections.map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-card border border-line bg-page p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="mono-label text-muted">
                      {ins.area} {ins.safetyCritical ? "· SAFETY CRITICAL" : ""}
                    </span>
                    <p className="text-sm text-ink">{ins.label}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(["pass", "advisory", "fail", "not_applicable"] as InspectionOutcome[]).map(
                      (outcome) => (
                        <button
                          key={outcome}
                          type="button"
                          onClick={() =>
                            callOps({
                              action: "record_inspection",
                              jobId: job.id,
                              inspectionId: ins.id,
                              outcome,
                            })
                          }
                          className={`px-3 py-2 mono-label border ${
                            ins.outcome === outcome
                              ? "border-accent bg-accent-fill text-on-fill font-medium"
                              : "border-line text-muted"
                          }`}
                        >
                          {outcome.replace("_", " ")}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* REQUEST ADDITIONAL CUSTOMER WORK (VARIATION) */}
            {job.status !== "completed" && job.status !== "closed" && (
              <div className="rounded-card border border-line bg-page p-4 space-y-3">
                <p className="mono-label text-accent">
                  Request Customer Approval for Additional Work
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Reason (e.g. Worn chain >0.75%)"
                    value={varReason}
                    onChange={(e) => setVarReason(e.target.value)}
                    className="border border-line bg-raised px-3 py-2 text-xs text-ink"
                  />
                  <input
                    type="text"
                    placeholder="Description & parts needed"
                    value={varDesc}
                    onChange={(e) => setVarDesc(e.target.value)}
                    className="border border-line bg-raised px-3 py-2 text-xs text-ink"
                  />
                  <input
                    type="number"
                    value={varPartsPence}
                    onChange={(e) => setVarPartsPence(Number(e.target.value))}
                    placeholder="Parts (pence)"
                    className="border border-line bg-raised px-3 py-2 text-xs text-ink"
                  />
                  <input
                    type="number"
                    value={varLabourPence}
                    onChange={(e) => setVarLabourPence(Number(e.target.value))}
                    placeholder="Additional Labour (pence)"
                    className="border border-line bg-raised px-3 py-2 text-xs text-ink"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleVariation(job.id)}
                  className="border border-accent px-4 py-2.5 mono-label text-accent"
                >
                  Send Variation for Customer Approval
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
