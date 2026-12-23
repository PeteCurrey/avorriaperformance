import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PassportView } from "@/components/passport/PassportView";
import type { PassportRecord } from "@/lib/control/jobs";
import { getRow } from "@/lib/control/store";
import { getCurrentSession } from "@/lib/auth";
import { readEcosystemDb, sanitizePassportForPublic } from "@/lib/ecosystem-store";
import { PassportQrCode } from "@/components/passport/PassportQrCode";
import { PassportInteractiveSection } from "@/components/passport/PassportInteractiveSection";

export const metadata: Metadata = {
  title: "Digital Bike Passport Record",
  description: "Verified AVORRIA Digital Bike Passport, component specification and service history.",
  robots: { index: false, follow: false },
};

export default async function DynamicPassportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getRow<PassportRecord>("passports", id).catch(() => null);
  if (record) return <PassportView id={id} record={record.data} />;

  const session = await getCurrentSession();
  const db = await readEcosystemDb();
  const passport = db.passports.find((p) => p.passportId === id);

  if (!passport) {
    notFound();
  }

  const isPrivileged =
    session &&
    (session.userId === passport.ownerId ||
      session.role === "technician" ||
      session.role === "admin");

  const publicView = sanitizePassportForPublic(passport);
  const pendingTransferForUser = Boolean(
    session &&
      db.ownershipTransfers.some(
        (t) =>
          t.passportId === passport.passportId &&
          t.status === "pending" &&
          t.toEmail.toLowerCase() === session.email.toLowerCase(),
      ),
  );

  return (
    <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Breadcrumbs
        items={[
          { label: "Bike Passport", href: "/passport" },
          { label: passport.passportId },
        ]}
      />

      <div className="rounded-card overflow-hidden border border-line bg-raised">
        <div className="border-b border-line bg-panel p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="mono-label text-accent">{passport.passportId}</span>
              <span className="rounded-card border border-line px-2.5 py-0.5 mono-label text-muted">
                {isPrivileged ? "Authenticated Owner / Tech View" : "Public QR View (Redacted)"}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-ink">
              {passport.year} {passport.make} {passport.model}
            </h1>
            <p className="text-xs text-muted">
              {passport.bicycleType.toUpperCase()} · Frame Size: {passport.frameSize} · Status:{" "}
              <span className="text-accent">{passport.maintenanceStatus.replace("_", " ")}</span>
            </p>
          </div>
          <PassportQrCode passportId={passport.passportId} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-line divide-y md:divide-y-0 md:divide-x divide-line">
          <div className="p-6">
            <p className="mono-label text-muted">Drivetrain</p>
            <p className="text-sm text-ink mt-1">{passport.drivetrainSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-muted">Braking System</p>
            <p className="text-sm text-ink mt-1">{passport.brakeSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-muted">Tyre &amp; Suspension Setup</p>
            <p className="text-sm text-ink mt-1">
              {passport.suspensionSpec ? `${passport.suspensionSpec} · ` : ""}
              {passport.tyreSetup}
            </p>
          </div>
        </div>

        {!isPrivileged ? (
          <div className="p-6 border-b border-line bg-page flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-muted">{publicView.privacyNotice}</p>
            <Link
              href="/login"
              className="mono-label text-accent hover:text-ink shrink-0"
            >
              Sign In for Full Owner Access
            </Link>
          </div>
        ) : (
          <div className="p-6 border-b border-line bg-page grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="mono-label text-accent">Masked Serial</p>
              <p className="font-mono text-ink mt-1">{passport.serialNumberMasked}</p>
            </div>
            <div>
              <p className="mono-label text-accent">Next Recommended Service</p>
              <p className="font-mono text-ink mt-1">{passport.nextRecommendedServiceDate}</p>
            </div>
            <div>
              <p className="mono-label text-accent">Recommended Actions</p>
              <p className="text-ink mt-1">
                {passport.recommendedActions[0] ?? "No urgent actions"}
              </p>
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          <h2 className="mono-label text-accent">Auditable Service History</h2>
          {passport.records.length === 0 ? (
            <p className="text-sm text-muted">
              No completed Avorria workshop entries recorded yet.
            </p>
          ) : (
            <div className="space-y-6">
              {passport.records.map((rec) => (
                <div key={rec.recordId} className="rounded-card border border-line bg-page p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div>
                      <span className="mono-label text-accent">{rec.recordId}</span>
                      <h3 className="text-lg text-ink">{rec.serviceName}</h3>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs text-ink">{rec.date}</p>
                      <p className="text-xs text-muted">{rec.technicianCredential}</p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-sm text-ink">
                    {rec.workCompleted.map((w) => (
                      <li key={w}>· {w}</li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {rec.measurements.map((m) => (
                      <div key={m.label} className="rounded-card border border-line bg-raised p-3 text-xs">
                        <p className="text-muted">{m.label}</p>
                        <p className="font-mono text-ink mt-1">{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-6 sm:p-8 border-t border-line">
          <PassportInteractiveSection
            passportId={passport.passportId}
            canEdit={Boolean(isPrivileged)}
            initialComponents={
              isPrivileged
                ? passport.componentInventory
                : publicView.componentInventory.map((c) => ({
                    ...c,
                    installedDate: "Redacted",
                  }))
            }
            initialSchedules={isPrivileged ? (passport.maintenanceSchedules ?? []) : []}
            pendingTransferForUser={pendingTransferForUser}
          />
        </div>
      </div>
    </div>
  );
}
