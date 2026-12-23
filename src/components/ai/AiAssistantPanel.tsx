"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, ShieldCheck, X } from "lucide-react";
import {
  AiAssistantType,
  AiConversationRecord,
  AiDiagnosticResult,
  AiRecommendationRecord,
  DigitalBikePassport,
} from "@/types/domain";

const MODES: Array<{ id: AiAssistantType; label: string }> = [
  { id: "bike-doctor", label: "AI Bike Doctor" },
  { id: "service-advisor", label: "Service Advisor" },
  { id: "maintenance-assistant", label: "Maintenance Assistant" },
  { id: "bike-builder", label: "Upgrade & Bike Builder" },
  { id: "suspension-advisor", label: "Suspension Advisor" },
];

const SUGGESTED_QUESTIONS = [
  "What maintenance does my bike need?",
  "When should I next service my suspension?",
  "What condition is my drivetrain in based on its service history?",
  "What upgrades would make the biggest difference?",
  "What should I check before my next ride?",
];

export function AiAssistantPanel({
  passports = [],
  authenticated = false,
}: {
  passports?: DigitalBikePassport[];
  authenticated?: boolean;
}) {
  const [assistantType, setAssistantType] = useState<AiAssistantType>("bike-doctor");
  const [passportId, setPassportId] = useState<string>(passports[0]?.passportId ?? "");
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [prompt, setPrompt] = useState("");
  const [riderWeightKg, setRiderWeightKg] = useState(76);
  const [terrain, setTerrain] = useState("Peak District gritstone & mixed trail");
  const [ridingStyle, setRidingStyle] = useState("all-mountain");
  const [photoNames, setPhotoNames] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiDiagnosticResult | null>(null);

  const [conversations, setConversations] = useState<AiConversationRecord[]>([]);
  const [recommendations, setRecommendations] = useState<AiRecommendationRecord[]>([]);
  const [quota, setQuota] = useState<{
    tier: string;
    usedThisMonth: number;
    monthlyLimit: number;
    remainingThisMonth: number;
  } | null>(null);

  // Cycling profile state
  const [showProfile, setShowProfile] = useState(false);
  const [primaryDiscipline, setPrimaryDiscipline] = useState("");
  const [typicalTerrain, setTypicalTerrain] = useState("");
  const [profileWeight, setProfileWeight] = useState("");
  const [aiPersonalisationEnabled, setAiPersonalisationEnabled] = useState(true);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authenticated) return;
    fetch("/api/ai")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setConversations(data.conversations ?? []);
        setRecommendations(data.recommendations ?? []);
        setQuota(data.quota ?? null);
      })
      .catch(() => {});

    fetch("/api/account/cycling-profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.profile) return;
        setPrimaryDiscipline(data.profile.primaryDiscipline ?? "");
        setTypicalTerrain(data.profile.typicalTerrain ?? "");
        setProfileWeight(data.profile.riderWeightKg ? String(data.profile.riderWeightKg) : "");
        setAiPersonalisationEnabled(Boolean(data.profile.aiPersonalisationEnabled));
      })
      .catch(() => {});
  }, [authenticated]);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assistantType,
          prompt: prompt.trim() || "What maintenance does my bike need?",
          passportId: passportId || undefined,
          conversationId,
          riderWeightKg: assistantType === "suspension-advisor" ? riderWeightKg : undefined,
          terrain: assistantType === "suspension-advisor" ? terrain : undefined,
          ridingStyle: assistantType === "suspension-advisor" ? ridingStyle : undefined,
          photoNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete AI assessment.");
        if (data.quota) setQuota(data.quota);
        setLoading(false);
        return;
      }
      setResult(data.result as AiDiagnosticResult);
      if (data.result?.conversationId) {
        setConversationId(data.result.conversationId);
      }
      if (data.quota) setQuota(data.quota);

      // Refresh recommendations & conversation history
      const refresh = await fetch("/api/ai");
      if (refresh.ok) {
        const refData = await refresh.json();
        setConversations(refData.conversations ?? []);
        setRecommendations(refData.recommendations ?? []);
      }
    } catch {
      setError("Network error contacting AI Cycling Intelligence.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRecStatus(id: string, status: "acknowledged" | "dismissed") {
    const res = await fetch("/api/ai/recommendations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recommendationId: id, status }),
    });
    if (res.ok) {
      setRecommendations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      );
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSavedMsg(null);
    const res = await fetch("/api/account/cycling-profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        primaryDiscipline: primaryDiscipline || undefined,
        typicalTerrain: typicalTerrain || undefined,
        riderWeightKg: profileWeight ? Number(profileWeight) : undefined,
        aiPersonalisationEnabled,
      }),
    });
    if (res.ok) {
      setProfileSavedMsg("Cycling profile saved.");
    }
  }

  const selectedBike = passports.find((p) => p.passportId === passportId);
  const activeRecs = recommendations.filter((r) => r.status === "active");

  if (!authenticated) {
    return (
      <div className="rounded-card border border-line bg-raised p-8 space-y-5">
        <p className="mono-label text-accent">Personalised Bike Intelligence</p>
        <h2 className="text-2xl font-light text-ink">
          Sign in to access your Bike Passport AI Assistant.
        </h2>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Avorria AI Cycling Intelligence connects directly to your registered Digital Bike
          Passports, service history, and membership allowance. Sign in or create a free rider
          account to begin.
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 bg-accent-fill px-6 py-3 mono-label text-on-fill font-medium hover:bg-invert"
        >
          Sign In / Create Free Account <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* USAGE METER & CYCLING PROFILE BAR */}
      <div className="rounded-card border border-line bg-raised p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="mono-label text-accent">
            {quota ? `${quota.tier.toUpperCase()} AI ALLOWANCE` : "AI ENTITLEMENT"}
          </span>
          <p className="text-xs text-ink">
            {quota
              ? `${quota.usedThisMonth} / ${quota.monthlyLimit} monthly interactions used (${quota.remainingThisMonth} remaining)`
              : "Loading allowance..."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedBike && (
            <span className="rounded-card border border-accent px-3 py-1 mono-label text-accent">
              Active Bike: {selectedBike.make} {selectedBike.model}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowProfile((v) => !v)}
            className="border border-line bg-page px-4 py-2 mono-label text-ink hover:border-accent"
          >
            {showProfile ? "Hide Cycling Profile" : "Cycling Profile"}
          </button>
        </div>
      </div>

      {showProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-card border border-line bg-raised p-6 grid grid-cols-1 sm:grid-cols-4 gap-4"
        >
          <input
            type="text"
            placeholder="Primary Discipline (e.g. Gravel)"
            value={primaryDiscipline}
            onChange={(e) => setPrimaryDiscipline(e.target.value)}
            className="border border-line bg-page px-3 py-2 text-xs text-ink"
          />
          <input
            type="text"
            placeholder="Typical Terrain (e.g. Peak Gritstone)"
            value={typicalTerrain}
            onChange={(e) => setTypicalTerrain(e.target.value)}
            className="border border-line bg-page px-3 py-2 text-xs text-ink"
          />
          <input
            type="number"
            placeholder="Rider Weight (kg)"
            value={profileWeight}
            onChange={(e) => setProfileWeight(e.target.value)}
            className="border border-line bg-page px-3 py-2 text-xs text-ink"
          />
          <button
            type="submit"
            className="bg-accent-fill py-2 mono-label text-on-fill font-medium hover:bg-invert"
          >
            Save Preferences
          </button>
          <label className="sm:col-span-4 flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={aiPersonalisationEnabled}
              onChange={(e) => setAiPersonalisationEnabled(e.target.checked)}
              className="accent-accent"
            />
            Allow Avorria AI to use my optional riding preferences for personalisation
          </label>
          {profileSavedMsg && <p className="sm:col-span-4 text-xs text-accent">{profileSavedMsg}</p>}
        </form>
      )}

      {/* MAIN ASSISTANT WORKSPACE */}
      <div className="rounded-card border border-line bg-raised p-7 sm:p-8 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-line pb-5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setAssistantType(m.id)}
              className={`px-4 py-2 mono-label border transition-colors ${
                assistantType === m.id
                  ? "border-accent bg-accent-fill text-on-fill font-medium"
                  : "border-line bg-page text-muted hover:text-ink"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleRun} className="space-y-5">
          <div>
            <label htmlFor="ai-bike" className="block mono-label text-muted mb-2">
              Select Bicycle Context
            </label>
            <select
              id="ai-bike"
              value={passportId}
              onChange={(e) => {
                setPassportId(e.target.value);
                setConversationId(undefined);
              }}
              className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
            >
              <option value="">General Cycling Conversation (No Bike Selected)</option>
              {passports.map((p) => (
                <option key={p.passportId} value={p.passportId}>
                  {p.passportId} — {p.year} {p.make} {p.model}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setPrompt(q)}
                className="border border-line bg-page px-3 py-1.5 text-xs text-muted hover:border-accent hover:text-ink"
              >
                {q}
              </button>
            ))}
          </div>

          {assistantType === "suspension-advisor" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block mono-label text-muted mb-2">Rider Weight (kg)</label>
                <input
                  type="number"
                  value={riderWeightKg}
                  onChange={(e) => setRiderWeightKg(Number(e.target.value))}
                  className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block mono-label text-muted mb-2">Primary Terrain</label>
                <input
                  type="text"
                  value={terrain}
                  onChange={(e) => setTerrain(e.target.value)}
                  className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block mono-label text-muted mb-2">Riding Style</label>
                <select
                  value={ridingStyle}
                  onChange={(e) => setRidingStyle(e.target.value)}
                  className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
                >
                  <option value="xc">XC / Efficiency</option>
                  <option value="all-mountain">Trail / All-Mountain</option>
                  <option value="enduro">Enduro / Aggressive</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="ai-prompt" className="block mono-label text-muted mb-2">
              Your Question or Symptoms *
            </label>
            <textarea
              id="ai-prompt"
              rows={3}
              required
              placeholder="Ask about maintenance intervals, component compatibility, setup, or symptoms..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full border border-line bg-page px-4 py-3 text-sm text-ink"
            />
          </div>

          {assistantType === "bike-doctor" && (
            <div>
              <label htmlFor="ai-photos" className="block mono-label text-muted mb-2">
                Optional Diagnostic Photo Reference
              </label>
              <input
                id="ai-photos"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 5);
                  setPhotoNames(files.map((f) => f.name));
                }}
                className="block w-full text-xs text-muted file:mr-4 file:border file:border-line file:bg-page file:px-4 file:py-2 file:mono-label file:text-ink"
              />
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-card border border-accent bg-panel p-3 text-xs text-ink">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-accent-fill px-7 py-3.5 mono-label text-on-fill font-medium hover:bg-invert transition-colors disabled:opacity-50"
          >
            {loading ? "Analysing Context..." : "Run AI Assessment"}
          </button>
        </form>

        {result && (
          <div className="border-t border-line pt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="mono-label text-accent">
                {result.assistantType} · Confidence: {result.confidence.replace("_", " ")}
              </span>
              <span className="mono-label text-muted">Ref: {result.id}</span>
            </div>

            <p className="text-sm text-ink leading-relaxed">{result.summary}</p>

            {result.compatibilityNote && (
              <div className="rounded-card border border-accent bg-panel p-3 text-xs text-accent font-mono">
                {result.compatibilityNote}
              </div>
            )}

            {result.safetyWarning && (
              <div className="rounded-card border border-accent bg-panel p-4 flex items-start gap-3 text-xs text-ink">
                <AlertTriangle className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <span>{result.safetyWarning}</span>
              </div>
            )}

            {result.confirmedFactsFromRecord.length > 0 && (
              <div className="rounded-card border border-line bg-page p-5 space-y-2">
                <p className="mono-label text-accent flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified AVORRIA Record
                </p>
                <ul className="space-y-1 text-xs text-ink">
                  {result.confirmedFactsFromRecord.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.possibleCauses.length > 0 && (
              <div className="space-y-2">
                <p className="mono-label text-muted">
                  AI Estimates &amp; Possible Causes (Not a Verified Inspection)
                </p>
                <ul className="space-y-1 text-xs text-muted">
                  {result.possibleCauses.map((c) => (
                    <li key={c}>· {c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <p className="mono-label text-muted">Recommended Next Steps</p>
              <ul className="space-y-1 text-xs text-ink">
                {result.recommendedNextSteps.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href={
                  result.recommendedServiceSlug
                    ? `/book?service=${result.recommendedServiceSlug}`
                    : "/book"
                }
                className="inline-flex items-center gap-2 border border-accent px-5 py-3 mono-label text-accent hover:bg-accent-fill hover:text-on-fill transition-colors"
              >
                Book Recommended Service <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* STRUCTURED RECOMMENDATIONS & CONVERSATION HISTORY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="rounded-card lg:col-span-7 border border-line bg-raised p-6 space-y-4">
          <p className="mono-label text-accent">
            Structured Recommendations ({activeRecs.length} Active)
          </p>
          {activeRecs.length === 0 ? (
            <p className="text-xs text-muted">
              Run an assessment on a registered Bike Passport to generate evidence-backed
              recommendations.
            </p>
          ) : (
            <div className="space-y-3">
              {activeRecs.map((rec) => (
                <div key={rec.id} className="rounded-card border border-line bg-page p-4 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="mono-label text-accent">
                      {rec.priority.replace("_", " ")} · {rec.sourceProvenance.replace("_", " ")}
                    </span>
                    <span className="mono-label text-muted">{rec.passportId}</span>
                  </div>
                  <p className="text-sm text-ink">{rec.description}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {rec.recommendedServiceSlug && (
                      <Link
                        href={`/book?service=${rec.recommendedServiceSlug}`}
                        className="bg-accent-fill px-3 py-1.5 mono-label text-on-fill font-medium"
                      >
                        Book Service
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRecStatus(rec.id, "acknowledged")}
                      className="inline-flex items-center gap-1 border border-line px-3 py-1.5 mono-label text-ink"
                    >
                      <Check className="h-3 w-3" aria-hidden="true" /> Acknowledge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecStatus(rec.id, "dismissed")}
                      className="inline-flex items-center gap-1 border border-line px-3 py-1.5 mono-label text-muted"
                    >
                      <X className="h-3 w-3" aria-hidden="true" /> Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card lg:col-span-5 border border-line bg-raised p-6 space-y-4">
          <p className="mono-label text-accent">Recent Conversations ({conversations.length})</p>
          {conversations.length === 0 ? (
            <p className="text-xs text-muted">No saved conversations yet.</p>
          ) : (
            <div className="space-y-2.5">
              {conversations.slice(0, 6).map((c) => (
                <div key={c.id} className="rounded-card border border-line bg-page p-3 text-xs space-y-1">
                  <p className="text-ink truncate">{c.title}</p>
                  <p className="text-muted">
                    {c.bikeLabel} · {c.messages.length} messages
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
