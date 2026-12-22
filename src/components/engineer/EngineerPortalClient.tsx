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
      <div className="border-b border-[#3A3E40] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="mono-label text-[#89917A]">Mobile Engineer Workspace</p>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0] mt-1">
            {technicianName}
          </h1>
          <p className="text-xs text-[#A7AAA5] mt-1">
            Assigned Digital Job Cards, Inspections, Variations &amp; Passport Completion.
          </p>
        </div>
        <Link
          href="/ai-bike-doctor"
          className="border border-[#89917A] px-5 py-3 mono-label text-[#89917A] text-center"
        >
          AI Workshop Assistant
        </Link>
      </div>

      {feedback && (
        <div className="border border-[#89917A] bg-[#89917A]/15 p-4 text-sm text-[#F4F4F0]">
          {feedback}
        </div>
      )}

      <div className="space-y-8">
        {jobs.map((job) => (
          <div key={job.id} className="border border-[#3A3E40] bg-[#292C2D] p-5 sm:p-7 space-y-6">
            <div className="border-b border-[#3A3E40] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="mono-label text-[#89917A]">
                  {job.jobReference} · {job.status.replace(/_/g, " ").toUpperCase()}
                </span>
                <h2 className="text-2xl font-light text-[#F4F4F0] mt-1">{job.bikeLabel}</h2>
                <p className="text-xs text-[#A7AAA5]">
                  {job.serviceName} · {job.customerName} · {job.locationAddress} ({job.postcode ?? ""})
                </p>
              </div>
              {job.passportId && (
                <Link
                  href={`/passport/${job.passportId}`}
                  className="border border-[#3A3E40] px-4 py-2.5 mono-label text-[#F4F4F0] text-center"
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
                  className="bg-[#89917A] py-3.5 px-4 mono-label text-[#161819] font-medium"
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
                  className="border border-[#3A3E40] py-3.5 px-4 mono-label text-[#F4F4F0]"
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
                  className="border border-[#89917A] py-3.5 px-4 mono-label text-[#89917A]"
                >
                  Submit for QC
                </button>
              )}
              {job.status !== "completed" && job.status !== "closed" && (
                <button
                  type="button"
                  onClick={() => callOps({ action: "complete_job", jobId: job.id })}
                  className="bg-[#89917A] py-3.5 px-4 mono-label text-[#161819] font-medium"
                >
                  Complete &amp; Update Passport
                </button>
              )}
            </div>

            {/* STRUCTURED INSPECTIONS */}
            <div className="space-y-3">
              <p className="mono-label text-[#89917A]">
                Inspection Checklist (Explicit Outcome Required)
              </p>
              {job.inspections.map((ins) => (
                <div
                  key={ins.id}
                  className="border border-[#3A3E40] bg-[#202324] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <span className="mono-label text-[#A7AAA5]">
                      {ins.area} {ins.safetyCritical ? "· SAFETY CRITICAL" : ""}
                    </span>
                    <p className="text-sm text-[#F4F4F0]">{ins.label}</p>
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
                              ? "border-[#89917A] bg-[#89917A] text-[#161819] font-medium"
                              : "border-[#3A3E40] text-[#A7AAA5]"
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
              <div className="border border-[#3A3E40] bg-[#202324] p-4 space-y-3">
                <p className="mono-label text-[#89917A]">
                  Request Customer Approval for Additional Work
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Reason (e.g. Worn chain >0.75%)"
                    value={varReason}
                    onChange={(e) => setVarReason(e.target.value)}
                    className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Description & parts needed"
                    value={varDesc}
                    onChange={(e) => setVarDesc(e.target.value)}
                    className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
                  />
                  <input
                    type="number"
                    value={varPartsPence}
                    onChange={(e) => setVarPartsPence(Number(e.target.value))}
                    placeholder="Parts (pence)"
                    className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
                  />
                  <input
                    type="number"
                    value={varLabourPence}
                    onChange={(e) => setVarLabourPence(Number(e.target.value))}
                    placeholder="Additional Labour (pence)"
                    className="border border-[#3A3E40] bg-[#292C2D] px-3 py-2 text-xs text-[#F4F4F0]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleVariation(job.id)}
                  className="border border-[#89917A] px-4 py-2.5 mono-label text-[#89917A]"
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
