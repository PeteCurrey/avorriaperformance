"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, LogOut } from "lucide-react";
import {
  BicycleType,
  BookingRecord,
  DigitalBikePassport,
  EventRegistration,
  MembershipSubscriptionRecord,
  ServicePlanEntitlementRecord,
  SubscriptionInvoiceRecord,
} from "@/types/domain";
import { VerifiedEntitlementSummary } from "@/lib/entitlements";
import { PassportQrCode } from "@/components/passport/PassportQrCode";
import { AiAssistantPanel } from "@/components/ai/AiAssistantPanel";
import { formatGBP } from "@/data/services";
import { SERVICE_PLANS } from "@/data/service-plans";

type AccountTab =
  | "overview"
  | "membership"
  | "service-plans"
  | "my-bikes"
  | "passports"
  | "service-history"
  | "maintenance"
  | "bookings"
  | "invoices"
  | "ai-assistant"
  | "events"
  | "settings";

const ACCOUNT_TABS: Array<{ id: AccountTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "membership", label: "Membership" },
  { id: "service-plans", label: "Service Plans" },
  { id: "my-bikes", label: "My Bikes" },
  { id: "passports", label: "Bike Passports" },
  { id: "service-history", label: "Service History" },
  { id: "maintenance", label: "Maintenance" },
  { id: "bookings", label: "Bookings" },
  { id: "invoices", label: "Payments & Invoices" },
  { id: "ai-assistant", label: "AI Assistant" },
  { id: "events", label: "Events" },
  { id: "settings", label: "Account Settings" },
];

export function AccountDashboardClient({
  userName,
  userEmail,
  initialPassports,
  membership,
  servicePlans,
  invoices = [],
  entitlementSummary,
  bookings,
  eventRegistrations,
  stripeConfigured,
}: {
  userName: string;
  userEmail: string;
  initialPassports: DigitalBikePassport[];
  membership: MembershipSubscriptionRecord | null;
  servicePlans: ServicePlanEntitlementRecord[];
  invoices?: SubscriptionInvoiceRecord[];
  entitlementSummary?: VerifiedEntitlementSummary;
  bookings: BookingRecord[];
  eventRegistrations: Array<EventRegistration & { eventTitle: string }>;
  stripeConfigured: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AccountTab>("overview");
  const [passports, setPassports] = useState(initialPassports);
  const [showAddBike, setShowAddBike] = useState(false);

  // Guided Bike Registration fields
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState(2026);
  const [bicycleType, setBicycleType] = useState<BicycleType>("road");
  const [frameSize, setFrameSize] = useState("54cm");
  const [frameColour, setFrameColour] = useState("Matte Graphite");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchaseRetailer, setPurchaseRetailer] = useState("");
  const [purchasePricePounds, setPurchasePricePounds] = useState("");
  const [description, setDescription] = useState("");
  const [isEbike, setIsEbike] = useState(false);
  const [ebikeClassification, setEbikeClassification] = useState("250W Pedelec (25 km/h)");
  const [motorSpec, setMotorSpec] = useState("");
  const [batterySpec, setBatterySpec] = useState("");
  const [drivetrainSpec, setDrivetrainSpec] = useState("");
  const [brakeSpec, setBrakeSpec] = useState("");
  const [tyreSetup, setTyreSetup] = useState("");
  const [regError, setRegError] = useState<string | null>(null);

  const [billingMessage, setBillingMessage] = useState<string | null>(null);
  const [transferEmail, setTransferEmail] = useState("");
  const [transferStatus, setTransferStatus] = useState<string | null>(null);

  // Account Settings
  const [profileName, setProfileName] = useState(userName);
  const [profilePhone, setProfilePhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function submitBikeRegistration(status: "draft" | "active") {
    setRegError(null);
    const res = await fetch("/api/passports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        registrationStatus: status,
        bicycleType,
        make,
        model,
        year,
        frameSize,
        frameColour,
        serialNumber,
        purchaseDate: purchaseDate || undefined,
        purchaseRetailer: purchaseRetailer || undefined,
        purchasePricePence: purchasePricePounds
          ? Math.round(Number(purchasePricePounds) * 100)
          : undefined,
        description: description || undefined,
        isEbike: isEbike || bicycleType === "e-bike",
        ebikeClassification: isEbike || bicycleType === "e-bike" ? ebikeClassification : undefined,
        motorSpec: motorSpec || undefined,
        batterySpec: batterySpec || undefined,
        drivetrainSpec: drivetrainSpec || "To be specified",
        brakeSpec: brakeSpec || "To be specified",
        tyreSetup: tyreSetup || "To be specified",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setRegError(data.error || "Unable to register bicycle.");
      return;
    }
    setPassports((prev) => [data.passport, ...prev]);
    setShowAddBike(false);
    setRegStep(1);
    setMake("");
    setModel("");
    setSerialNumber("");
  }

  async function handleSubscribe(
    productType: "membership" | "service_plan",
    planId: string,
    billingCycle: "free" | "monthly" | "annual",
  ) {
    setBillingMessage(null);
    const res = await fetch("/api/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productType, planId, billingCycle }),
    });
    const data = await res.json();
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }
    setBillingMessage(data.error || "Subscription state updated.");
  }

  async function handleTransferRequest(passportId: string) {
    if (!transferEmail.trim()) return;
    setTransferStatus(null);
    const res = await fetch(`/api/passports/${passportId}/transfer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "initiate", toEmail: transferEmail }),
    });
    const data = await res.json();
    if (res.ok) {
      setTransferStatus(`Ownership transfer ${data.transfer.id} logged for ${data.transfer.toEmail}.`);
      setTransferEmail("");
    } else {
      setTransferStatus(data.error || "Transfer request failed.");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsMsg(null);
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: profileName,
        phone: profilePhone || undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSettingsMsg("Account settings updated.");
      setCurrentPassword("");
      setNewPassword("");
    } else {
      setSettingsMsg(data.error || "Failed to update settings.");
    }
  }

  const allServiceRecords = passports.flatMap((p) =>
    p.records.map((r) => ({ ...r, bikeName: `${p.make} ${p.model}`, passportId: p.passportId })),
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#3A3E40] pb-6">
        <div>
          <p className="mono-label text-[#89917A]">Unified Customer Account</p>
          <h1 className="font-editorial text-4xl text-[#F4F4F0] mt-1">{profileName}</h1>
          <p className="text-xs text-[#A7AAA5] mt-1">{userEmail}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/book"
            className="bg-[#89917A] px-5 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
          >
            Book Service
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-[#3A3E40] px-4 py-2.5 mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign Out
          </button>
        </div>
      </div>

      {/* 9-SECTION ACCOUNT NAVIGATION */}
      <nav aria-label="Account sections" className="flex flex-wrap gap-2 border-b border-[#3A3E40] pb-4">
        {ACCOUNT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 mono-label border transition-colors ${
              activeTab === tab.id
                ? "border-[#89917A] bg-[#89917A] text-[#161819] font-medium"
                : "border-[#3A3E40] bg-[#292C2D] text-[#A7AAA5] hover:text-[#F4F4F0]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* OVERVIEW */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Registered Bikes</p>
            <p className="text-3xl font-light text-[#F4F4F0] mt-2">{passports.length}</p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Service Records</p>
            <p className="text-3xl font-light text-[#F4F4F0] mt-2">{allServiceRecords.length}</p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Available Entitlements</p>
            <p className="text-3xl font-light text-[#89917A] mt-2">
              {entitlementSummary?.totalRemainingVisits ?? 0} visits
            </p>
          </div>
          <div className="border border-[#3A3E40] bg-[#292C2D] p-6">
            <p className="mono-label text-[#A7AAA5]">Membership Tier</p>
            <p className="text-xl font-mono text-[#89917A] mt-2">
              {membership?.tier ?? "avorria-free"}
            </p>
          </div>
        </div>
      )}

      {/* MY BIKES & BIKE PASSPORTS */}
      {(activeTab === "overview" || activeTab === "my-bikes" || activeTab === "passports") && (
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="mono-label text-[#89917A]">Digital Bike Identity</p>
              <h2 className="text-2xl font-light text-[#F4F4F0]">
                Registered Bicycles &amp; Passports ({passports.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddBike((v) => !v)}
              className="inline-flex items-center gap-2 bg-[#89917A] px-5 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Register Bike
            </button>
          </div>

          {showAddBike && (
            <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-6">
              <div className="flex items-center justify-between border-b border-[#3A3E40] pb-4">
                <span className="mono-label text-[#89917A]">
                  Guided Bike Registration · Step {regStep} of 3
                </span>
                <div className="flex gap-2">
                  {[1, 2, 3].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRegStep(s as 1 | 2 | 3)}
                      className={`px-2.5 py-1 mono-label border ${
                        regStep === s
                          ? "border-[#89917A] text-[#89917A]"
                          : "border-[#3A3E40] text-[#A7AAA5]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {regStep === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Manufacturer (e.g. Canyon) *"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Model (e.g. Aeroad CFR) *"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <select
                    value={bicycleType}
                    onChange={(e) => setBicycleType(e.target.value as BicycleType)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  >
                    <option value="road">Road</option>
                    <option value="gravel">Gravel</option>
                    <option value="mountain">Mountain</option>
                    <option value="e-bike">E-Bike</option>
                    <option value="hybrid-commuter">Hybrid / Commuter</option>
                    <option value="time-trial">Time Trial</option>
                    <option value="cargo-utility">Cargo / Utility</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Model Year *"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Frame Size (e.g. 54cm) *"
                    value={frameSize}
                    onChange={(e) => setFrameSize(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Frame Colour"
                    value={frameColour}
                    onChange={(e) => setFrameColour(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Frame Serial Number *"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="sm:col-span-3 border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                </div>
              )}

              {regStep === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input
                    type="date"
                    placeholder="Purchase Date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="text"
                    placeholder="Purchase Retailer (Optional)"
                    value={purchaseRetailer}
                    onChange={(e) => setPurchaseRetailer(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <input
                    type="number"
                    placeholder="Purchase Price £ (Optional, Private)"
                    value={purchasePricePounds}
                    onChange={(e) => setPurchasePricePounds(e.target.value)}
                    className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                  <textarea
                    rows={2}
                    placeholder="Bike description / custom notes"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="sm:col-span-3 border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                  />
                </div>
              )}

              {regStep === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      placeholder="Drivetrain Spec"
                      value={drivetrainSpec}
                      onChange={(e) => setDrivetrainSpec(e.target.value)}
                      className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                    />
                    <input
                      type="text"
                      placeholder="Braking Spec"
                      value={brakeSpec}
                      onChange={(e) => setBrakeSpec(e.target.value)}
                      className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                    />
                    <input
                      type="text"
                      placeholder="Tyre Setup"
                      value={tyreSetup}
                      onChange={(e) => setTyreSetup(e.target.value)}
                      className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#F4F4F0]">
                    <input
                      type="checkbox"
                      checked={isEbike || bicycleType === "e-bike"}
                      onChange={(e) => setIsEbike(e.target.checked)}
                      className="accent-[#89917A]"
                    />
                    This is an E-Bike (include motor &amp; battery specs)
                  </label>
                  {(isEbike || bicycleType === "e-bike") && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <input
                        type="text"
                        placeholder="E-Bike Classification"
                        value={ebikeClassification}
                        onChange={(e) => setEbikeClassification(e.target.value)}
                        className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                      />
                      <input
                        type="text"
                        placeholder="Motor (e.g. Bosch Performance CX)"
                        value={motorSpec}
                        onChange={(e) => setMotorSpec(e.target.value)}
                        className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                      />
                      <input
                        type="text"
                        placeholder="Battery (e.g. 750Wh PowerTube)"
                        value={batterySpec}
                        onChange={(e) => setBatterySpec(e.target.value)}
                        className="border border-[#3A3E40] bg-[#202324] px-3 py-2.5 text-sm text-[#F4F4F0]"
                      />
                    </div>
                  )}
                </div>
              )}

              {regError && (
                <div role="alert" className="border border-[#89917A] bg-[#161819] p-3 text-xs text-[#F4F4F0]">
                  {regError}
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => submitBikeRegistration("draft")}
                  className="border border-[#3A3E40] px-5 py-2.5 mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
                >
                  Save Draft &amp; Return Later
                </button>
                <div className="flex gap-3">
                  {regStep < 3 ? (
                    <button
                      type="button"
                      onClick={() => setRegStep((s) => (s + 1) as 2 | 3)}
                      className="bg-[#89917A] px-6 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
                    >
                      Next Step →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => submitBikeRegistration("active")}
                      className="bg-[#89917A] px-6 py-2.5 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
                    >
                      Activate &amp; Generate QR Bike Passport
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {passports.map((bike) => (
              <div
                key={bike.passportId}
                className="border border-[#3A3E40] bg-[#292C2D] p-7 flex flex-col sm:flex-row gap-6 justify-between"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="mono-label text-[#89917A]">{bike.passportId}</span>
                    <span className="mono-label text-[#A7AAA5]">
                      {bike.registrationStatus === "draft" ? "DRAFT" : bike.maintenanceStatus}
                    </span>
                  </div>
                  <h3 className="text-xl font-light text-[#F4F4F0]">
                    {bike.year} {bike.make} {bike.model}
                  </h3>
                  <p className="text-xs text-[#A7AAA5]">{bike.drivetrainSpec}</p>
                  <p className="text-xs text-[#A7AAA5]">
                    Next Service:{" "}
                    <span className="font-mono text-[#F4F4F0]">{bike.nextRecommendedServiceDate}</span>
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href={`/passport/${bike.passportId}`}
                      className="border border-[#89917A] px-4 py-2 mono-label text-[#89917A] hover:bg-[#89917A] hover:text-[#161819]"
                    >
                      Open Passport
                    </Link>
                    <div className="flex items-center gap-2">
                      <input
                        type="email"
                        placeholder="Transfer to email..."
                        value={transferEmail}
                        onChange={(e) => setTransferEmail(e.target.value)}
                        className="border border-[#3A3E40] bg-[#202324] px-2.5 py-1.5 text-xs text-[#F4F4F0]"
                      />
                      <button
                        type="button"
                        onClick={() => handleTransferRequest(bike.passportId)}
                        className="border border-[#3A3E40] px-3 py-1.5 mono-label text-[#A7AAA5] hover:text-[#F4F4F0]"
                      >
                        Transfer
                      </button>
                    </div>
                  </div>
                </div>
                <PassportQrCode passportId={bike.passportId} />
              </div>
            ))}
          </div>
          {transferStatus && <p className="text-xs text-[#89917A]">{transferStatus}</p>}
        </section>
      )}

      {/* BOOKINGS */}
      {(activeTab === "overview" || activeTab === "bookings") && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <p className="mono-label text-[#89917A]">Booking Requests &amp; Invoices</p>
            {bookings.length === 0 ? (
              <p className="text-sm text-[#A7AAA5]">No booking requests submitted under {userEmail} yet.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {bookings.map((b) => (
                  <li key={b.reference} className="border-b border-[#3A3E40] pb-3 flex justify-between">
                    <div>
                      <span className="font-mono text-[#89917A]">{b.reference}</span>
                      <p className="text-xs text-[#A7AAA5]">{b.payload.preferredDate} · {b.status}</p>
                    </div>
                    <span className="font-mono text-[#F4F4F0]">{formatGBP(b.estimatedTotalPence)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <p className="mono-label text-[#89917A]">Event Registrations</p>
            {eventRegistrations.length === 0 ? (
              <p className="text-sm text-[#A7AAA5]">
                No active event registrations. Browse{" "}
                <Link href="/events" className="underline text-[#F4F4F0]">
                  upcoming clinics
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-3 text-sm">
                {eventRegistrations.map((r) => (
                  <li key={r.id} className="border-b border-[#3A3E40] pb-3 flex justify-between">
                    <span className="text-[#F4F4F0]">{r.eventTitle}</span>
                    <span className="mono-label text-[#89917A]">{r.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* SERVICE HISTORY */}
      {activeTab === "service-history" && (
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <p className="mono-label text-[#89917A]">Verified Service History Across All Bikes</p>
          {allServiceRecords.length === 0 ? (
            <p className="text-sm text-[#A7AAA5]">No completed service records yet.</p>
          ) : (
            <div className="space-y-3">
              {allServiceRecords.map((rec) => (
                <div key={rec.recordId} className="border border-[#3A3E40] bg-[#202324] p-4 flex justify-between items-center">
                  <div>
                    <span className="mono-label text-[#89917A]">{rec.passportId} · {rec.recordId}</span>
                    <p className="text-sm text-[#F4F4F0]">{rec.bikeName} — {rec.serviceName}</p>
                    <p className="text-xs text-[#A7AAA5]">{rec.date} · {rec.technicianName}</p>
                  </div>
                  <Link href={`/passport/${rec.passportId}`} className="mono-label text-[#89917A]">
                    View →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MAINTENANCE */}
      {activeTab === "maintenance" && (
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <p className="mono-label text-[#89917A]">Upcoming &amp; Overdue Maintenance</p>
          {passports.map((p) => (
            <div key={p.passportId} className="border border-[#3A3E40] bg-[#202324] p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-[#F4F4F0]">{p.make} {p.model} ({p.passportId})</span>
                <span className="mono-label text-[#89917A]">{p.maintenanceStatus}</span>
              </div>
              <p className="text-xs text-[#A7AAA5]">Next due: {p.nextRecommendedServiceDate}</p>
            </div>
          ))}
        </section>
      )}

      {/* EVENTS */}
      {activeTab === "events" && (
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <div className="flex items-center justify-between">
            <p className="mono-label text-[#89917A]">Your Event Registrations</p>
            <Link href="/events" className="mono-label text-[#F4F4F0] hover:text-[#89917A]">
              Browse Calendar →
            </Link>
          </div>
          {eventRegistrations.length === 0 ? (
            <p className="text-sm text-[#A7AAA5]">No event registrations yet.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {eventRegistrations.map((r) => (
                <li key={r.id} className="border-b border-[#3A3E40] pb-3 flex justify-between">
                  <span className="text-[#F4F4F0]">{r.eventTitle}</span>
                  <span className="mono-label text-[#89917A]">{r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* PAYMENTS & INVOICES */}
      {activeTab === "invoices" && (
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
          <p className="mono-label text-[#89917A]">Payments, Invoices &amp; Billing History</p>
          {invoices.length === 0 ? (
            <p className="text-sm text-[#A7AAA5]">
              No subscription or service plan invoices recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {invoices.map((inv) => (
                <div key={inv.id} className="border border-[#3A3E40] bg-[#202324] p-4 flex justify-between items-center text-sm">
                  <div>
                    <span className="mono-label text-[#89917A]">{inv.id}</span>
                    <p className="text-[#F4F4F0]">{inv.productName}</p>
                    <p className="text-xs text-[#A7AAA5]">{inv.createdAt.slice(0, 10)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[#F4F4F0]">{formatGBP(inv.amountPence)}</p>
                    <p className="mono-label text-[#89917A]">{inv.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SERVICE PLANS */}
      {activeTab === "service-plans" && (
        <section className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-5">
          <div className="flex items-center justify-between">
            <p className="mono-label text-[#89917A]">Bike Care Service Plans</p>
            <Link href="/service-plans" className="mono-label text-[#F4F4F0] hover:text-[#89917A]">
              Compare All 5 Plans →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SERVICE_PLANS.map((sp) => (
              <div key={sp.slug} className="border border-[#3A3E40] bg-[#202324] p-5 space-y-3">
                <div className="flex justify-between">
                  <span className="text-base font-light text-[#F4F4F0]">{sp.name}</span>
                  <span className="font-mono text-sm text-[#89917A]">
                    {formatGBP(sp.annualPricePence)}/yr
                  </span>
                </div>
                <p className="text-xs text-[#A7AAA5]">{sp.tagline}</p>
                <button
                  type="button"
                  onClick={() => handleSubscribe("service_plan", sp.slug, "annual")}
                  className="border border-[#89917A] px-4 py-2 mono-label text-[#89917A] hover:bg-[#89917A] hover:text-[#161819]"
                >
                  Subscribe ({sp.includedVisitsPerYear} visits/yr)
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* MEMBERSHIP */}
      {(activeTab === "overview" || activeTab === "membership") && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="mono-label text-[#89917A]">Membership Status</span>
              <span className="mono-label text-[#F4F4F0]">{membership?.tier ?? "avorria-free"}</span>
            </div>
            <p className="text-sm text-[#A7AAA5]">
              Verified Payment:{" "}
              <span className="text-[#F4F4F0]">{membership?.verifiedPayment ? "Yes" : "Pending"}</span> ·
              Stripe: <span className="text-[#F4F4F0]">{stripeConfigured ? "Configured" : "Pre-launch"}</span>
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleSubscribe("membership", "avorria-plus", "monthly")}
                className="border border-[#89917A] px-4 py-2 mono-label text-[#89917A] hover:bg-[#89917A] hover:text-[#161819]"
              >
                Upgrade to Plus (£19.99/mo)
              </button>
              <button
                type="button"
                onClick={() => handleSubscribe("membership", "avorria-performance", "monthly")}
                className="border border-[#3A3E40] px-4 py-2 mono-label text-[#F4F4F0] hover:border-[#89917A]"
              >
                Upgrade to Performance (£34.99/mo)
              </button>
            </div>
            {billingMessage && (
              <p className="text-xs text-[#89917A] border border-[#3A3E40] bg-[#202324] p-3">
                {billingMessage}
              </p>
            )}
          </div>

          <div className="border border-[#3A3E40] bg-[#292C2D] p-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="mono-label text-[#89917A]">Service Plan Entitlements</span>
              <span className="mono-label text-[#F4F4F0]">{servicePlans.length} Active</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {SERVICE_PLANS.slice(0, 2).map((sp) => (
                <button
                  key={sp.slug}
                  type="button"
                  onClick={() => handleSubscribe("service_plan", sp.slug, "annual")}
                  className="border border-[#3A3E40] px-3 py-2 mono-label text-[#A7AAA5] hover:border-[#89917A] hover:text-[#F4F4F0]"
                >
                  Activate {sp.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AI ASSISTANT */}
      {activeTab === "ai-assistant" && (
        <AiAssistantPanel passports={passports} authenticated />
      )}

      {/* ACCOUNT SETTINGS */}
      {activeTab === "settings" && (
        <form onSubmit={handleSaveSettings} className="border border-[#3A3E40] bg-[#292C2D] p-7 max-w-xl space-y-4">
          <p className="mono-label text-[#89917A]">Profile &amp; Security Settings</p>
          <div>
            <label className="block mono-label text-[#A7AAA5] mb-1.5">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-sm text-[#F4F4F0]"
            />
          </div>
          <div>
            <label className="block mono-label text-[#A7AAA5] mb-1.5">Telephone</label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-sm text-[#F4F4F0]"
            />
          </div>
          <div className="pt-2 border-t border-[#3A3E40] space-y-3">
            <p className="mono-label text-[#A7AAA5]">Change Password (Optional)</p>
            <input
              type="password"
              placeholder="Current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-sm text-[#F4F4F0]"
            />
            <input
              type="password"
              placeholder="New password (min 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-[#3A3E40] bg-[#202324] px-4 py-2.5 text-sm text-[#F4F4F0]"
            />
          </div>
          {settingsMsg && <p className="text-xs text-[#89917A]">{settingsMsg}</p>}
          <button
            type="submit"
            className="bg-[#89917A] px-6 py-3 mono-label text-[#161819] font-medium hover:bg-[#F4F4F0]"
          >
            Save Account Settings
          </button>
        </form>
      )}
    </div>
  );
}
