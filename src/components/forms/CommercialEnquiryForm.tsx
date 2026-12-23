"use client";

import { useState } from "react";
import { Check, AlertCircle } from "lucide-react";

export function CommercialEnquiryForm() {
  const [organisationName, setOrganisationName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [audienceType, setAudienceType] = useState("employer-workplace");
  const [fleetSize, setFleetSize] = useState("");
  const [locations, setLocations] = useState("");
  const [bicycleTypes, setBicycleTypes] = useState("");
  const [requirements, setRequirements] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationName,
          contactName,
          contactEmail,
          contactPhone,
          audienceType,
          fleetSize,
          locations,
          bicycleTypes,
          requirements,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please complete all required fields.");
        setSubmitting(false);
        return;
      }
      setReference(data.reference);
    } catch {
      setError("We couldn't send that. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (reference) {
    return (
      <div className="rounded-card border border-line bg-raised p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center bg-accent-fill text-on-fill">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="mono-label text-accent">We've got your enquiry</span>
        </div>
        <h3 className="font-display text-2xl text-ink">
          Reference: <span className="font-mono">{reference}</span>
        </h3>
        <p className="text-sm text-muted">
          We'll look at the bikes and the site, then come back to you with a price.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-card border border-line bg-raised p-6 sm:p-8 space-y-6" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="orgName" className="block mono-label text-ink mb-2">
            Organisation
          </label>
          <input
            id="orgName"
            type="text"
            required
            value={organisationName}
            onChange={(e) => setOrganisationName(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="audienceType" className="block mono-label text-ink mb-2">
            Type
          </label>
          <select
            id="audienceType"
            value={audienceType}
            onChange={(e) => setAudienceType(e.target.value)}
            className="field"
          >
            <option value="employer-workplace">Employer</option>
            <option value="bicycle-retailer">Bike shop</option>
            <option value="cycling-club">Cycling club</option>
            <option value="event-organiser">Event organiser</option>
            <option value="commercial-fleet">Hire or company fleet</option>
            <option value="delivery-utility">Delivery or cargo bikes</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label htmlFor="contactName" className="block mono-label text-ink mb-2">
            Your name
          </label>
          <input
            id="contactName"
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="contactEmail" className="block mono-label text-ink mb-2">
            Email
          </label>
          <input
            id="contactEmail"
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="contactPhone" className="block mono-label text-ink mb-2">
            Phone
          </label>
          <input
            id="contactPhone"
            type="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="field"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label htmlFor="fleetSize" className="block mono-label text-ink mb-2">
            How many bikes
          </label>
          <input
            id="fleetSize"
            type="text"
            required
            placeholder="About 20"
            value={fleetSize}
            onChange={(e) => setFleetSize(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="locations" className="block mono-label text-ink mb-2">
            Where they are
          </label>
          <input
            id="locations"
            type="text"
            required
            placeholder="Sheffield S1"
            value={locations}
            onChange={(e) => setLocations(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="bicycleTypes" className="block mono-label text-ink mb-2">
            What kind
          </label>
          <input
            id="bicycleTypes"
            type="text"
            required
            placeholder="Commuters and e-bikes"
            value={bicycleTypes}
            onChange={(e) => setBicycleTypes(e.target.value)}
            className="field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="requirements" className="block mono-label text-ink mb-2">
          What do you need?
        </label>
        <textarea
          id="requirements"
          rows={4}
          required
          placeholder="A one-off service day, or regular visits?"
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          className="field"
        />
      </div>

      {error && (
        <div role="alert" className="rounded-card border border-accent bg-accent-fill/15 p-3 text-ink flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary disabled:opacity-70"
      >
        {submitting ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
