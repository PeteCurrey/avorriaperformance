import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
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

      <div className="border border-[#3A3E40] bg-[#292C2D]">
        <div className="border-b border-[#3A3E40] bg-[#161819] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="mono-label text-[#89917A]">{passport.passportId}</span>
              <span className="border border-[#3A3E40] px-2.5 py-0.5 mono-label text-[#A7AAA5]">
                {isPrivileged ? "Authenticated Owner / Tech View" : "Public QR View (Redacted)"}
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#F4F4F0]">
              {passport.year} {passport.make} {passport.model}
            </h1>
            <p className="text-xs text-[#A7AAA5]">
              {passport.bicycleType.toUpperCase()} · Frame Size: {passport.frameSize} · Status:{" "}
              <span className="text-[#89917A] uppercase">{passport.maintenanceStatus.replace("_", " ")}</span>
            </p>
          </div>
          <PassportQrCode passportId={passport.passportId} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#3A3E40] divide-y md:divide-y-0 md:divide-x divide-[#3A3E40]">
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Drivetrain</p>
            <p className="text-sm text-[#F4F4F0] mt-1">{passport.drivetrainSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Braking System</p>
            <p className="text-sm text-[#F4F4F0] mt-1">{passport.brakeSpec}</p>
          </div>
          <div className="p-6">
            <p className="mono-label text-[#A7AAA5]">Tyre &amp; Suspension Setup</p>
            <p className="text-sm text-[#F4F4F0] mt-1">
              {passport.suspensionSpec ? `${passport.suspensionSpec} · ` : ""}
              {passport.tyreSetup}
            </p>
          </div>
        </div>

        {!isPrivileged ? (
          <div className="p-6 border-b border-[#3A3E40] bg-[#202324] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#A7AAA5]">{publicView.privacyNotice}</p>
            <Link
              href="/login"
              className="mono-label text-[#89917A] hover:text-[#F4F4F0] shrink-0"
            >
              Sign In for Full Owner Access
            </Link>
          </div>
        ) : (
          <div className="p-6 border-b border-[#3A3E40] bg-[#202324] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="mono-label text-[#89917A]">Masked Serial</p>
              <p className="font-mono text-[#F4F4F0] mt-1">{passport.serialNumberMasked}</p>
            </div>
            <div>
              <p className="mono-label text-[#89917A]">Next Recommended Service</p>
              <p className="font-mono text-[#F4F4F0] mt-1">{passport.nextRecommendedServiceDate}</p>
            </div>
            <div>
              <p className="mono-label text-[#89917A]">Recommended Actions</p>
              <p className="text-[#F4F4F0] mt-1">
                {passport.recommendedActions[0] ?? "No urgent actions"}
              </p>
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          <h2 className="mono-label text-[#89917A]">Auditable Service History</h2>
          {passport.records.length === 0 ? (
            <p className="text-sm text-[#A7AAA5]">
              No completed Avorria workshop entries recorded yet.
            </p>
          ) : (
            <div className="space-y-6">
              {passport.records.map((rec) => (
                <div key={rec.recordId} className="border border-[#3A3E40] bg-[#202324] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3A3E40] pb-3">
                    <div>
                      <span className="mono-label text-[#89917A]">{rec.recordId}</span>
                      <h3 className="text-lg font-light text-[#F4F4F0]">{rec.serviceName}</h3>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs text-[#F4F4F0]">{rec.date}</p>
                      <p className="text-xs text-[#A7AAA5]">{rec.technicianCredential}</p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-sm text-[#F4F4F0]">
                    {rec.workCompleted.map((w) => (
                      <li key={w}>· {w}</li>
                    ))}
                  </ul>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {rec.measurements.map((m) => (
                      <div key={m.label} className="border border-[#3A3E40] bg-[#292C2D] p-3 text-xs">
                        <p className="text-[#A7AAA5]">{m.label}</p>
                        <p className="font-mono text-[#F4F4F0] mt-1">{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-6 sm:p-8 border-t border-[#3A3E40]">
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
