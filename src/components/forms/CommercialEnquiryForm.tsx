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
      setError("Network error submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (reference) {
    return (
      <div className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-7 w-7 items-center justify-center bg-[#89917A] text-[#161819]">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="mono-label text-[#89917A]">Commercial Enquiry Received</span>
        </div>
        <h3 className="text-2xl font-light text-[#F4F4F0]">
          Reference: <span className="font-mono">{reference}</span>
        </h3>
        <p className="text-sm text-[#A7AAA5]">
          Thank you. Our commercial operations team will review your fleet profile and site
          locations before preparing a scoped proposal.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#3A3E40] bg-[#292C2D] p-8 space-y-6" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="orgName" className="block mono-label text-[#F4F4F0] mb-2">
            Company / Organisation *
          </label>
          <input
            id="orgName"
            type="text"
            required
            value={organisationName}
            onChange={(e) => setOrganisationName(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
        <div>
          <label htmlFor="audienceType" className="block mono-label text-[#F4F4F0] mb-2">
            Organisation Category *
          </label>
          <select
            id="audienceType"
            value={audienceType}
            onChange={(e) => setAudienceType(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          >
            <option value="employer-workplace">Employer / Corporate Workplace</option>
            <option value="bicycle-retailer">Bicycle Retailer (Assembly / PDI)</option>
            <option value="cycling-club">Cycling Club</option>
            <option value="event-organiser">Event Organiser</option>
            <option value="commercial-fleet">Commercial Fleet Operator</option>
            <option value="delivery-utility">Delivery / Utility Bicycle Operator</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label htmlFor="contactName" className="block mono-label text-[#F4F4F0] mb-2">
            Contact Name *
          </label>
          <input
            id="contactName"
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
        <div>
          <label htmlFor="contactEmail" className="block mono-label text-[#F4F4F0] mb-2">
            Work Email *
          </label>
          <input
            id="contactEmail"
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
        <div>
          <label htmlFor="contactPhone" className="block mono-label text-[#F4F4F0] mb-2">
            Telephone *
          </label>
          <input
            id="contactPhone"
            type="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label htmlFor="fleetSize" className="block mono-label text-[#F4F4F0] mb-2">
            Approximate Fleet / Bike Count *
          </label>
          <input
            id="fleetSize"
            type="text"
            required
            placeholder="e.g. 15–25 bikes"
            value={fleetSize}
            onChange={(e) => setFleetSize(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
        <div>
          <label htmlFor="locations" className="block mono-label text-[#F4F4F0] mb-2">
            Site Location(s) / Postcodes *
          </label>
          <input
            id="locations"
            type="text"
            required
            placeholder="e.g. Sheffield S1 & Derby DE24"
            value={locations}
            onChange={(e) => setLocations(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
        <div>
          <label htmlFor="bicycleTypes" className="block mono-label text-[#F4F4F0] mb-2">
            Bicycle Types *
          </label>
          <input
            id="bicycleTypes"
            type="text"
            required
            placeholder="e.g. Commuter e-bikes & cargo"
            value={bicycleTypes}
            onChange={(e) => setBicycleTypes(e.target.value)}
            className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="requirements" className="block mono-label text-[#F4F4F0] mb-2">
          Servicing Requirements &amp; Frequency *
        </label>
        <textarea
          id="requirements"
          rows={4}
          required
          placeholder="Outline workplace clinic frequency, fleet condition assessments, or retailer PDI volume..."
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-3 text-sm text-[#F4F4F0]"
        />
      </div>

      {error && (
        <div role="alert" className="border border-[#89917A] bg-[#89917A]/15 p-3 text-xs text-[#F4F4F0] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-[#89917A]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="bg-[#89917A] px-8 py-4 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0] transition-colors disabled:opacity-50"
      >
        {submitting ? "Sending Enquiry..." : "Submit Commercial Enquiry"}
      </button>
    </form>
  );
}
