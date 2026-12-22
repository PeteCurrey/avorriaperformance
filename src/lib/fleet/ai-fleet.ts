import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { DigitalBikePassport, FleetDefectReport, FleetLocation } from "@/types/domain";

export interface FleetAiBriefing {
  organisationId: string;
  organisationName: string;
  verifiedFleetFacts: string[];
  estimatedWorkloadForecasts: string[];
  recommendedActions: string[];
  disclaimer: string;
}

/**
 * Organisation-scoped Fleet AI Intelligence.
 * Strictly isolated to a single organisation's authorised data.
 * Distinguishes verified records from estimated forecasts.
 */
export function runFleetAiBriefing(
  db: EcosystemDatabase,
  params: {
    organisationId: string;
    question?: string;
  },
): FleetAiBriefing | null {
  const org = db.fleets.find((f) => f.id === params.organisationId);
  if (!org) return null;

  const bikes: DigitalBikePassport[] = db.passports.filter(
    (p) => p.fleetOrganisationId === org.id,
  );
  const defects: FleetDefectReport[] = db.fleetDefects.filter(
    (d) => d.fleetOrganisationId === org.id,
  );
  const locations: FleetLocation[] = (db.fleetLocations ?? []).filter(
    (l) => l.organisationId === org.id,
  );

  const overdueOrAttention = bikes.filter((b) => b.maintenanceStatus !== "optimal");
  const outOfService = bikes.filter((b) => b.fleetStatus === "out_of_service");
  const openDefects = defects.filter((d) => d.status !== "resolved");

  const verifiedFleetFacts: string[] = [
    `Organisation: ${org.name} (${bikes.length} registered fleet assets across ${locations.length} locations).`,
    `Assets requiring attention or overdue: ${overdueOrAttention.length} (${overdueOrAttention
      .map((b) => b.fleetAssetCode ?? b.passportId)
      .join(", ") || "None"}).`,
    `Assets currently marked Out of Service: ${outOfService.length}.`,
    `Open defect reports: ${openDefects.length} (${openDefects.reduce((s, d) => s + d.downtimeHours, 0)} logged downtime hours).`,
  ];

  // Location breakdown from verified asset assignments
  for (const loc of locations) {
    const locBikes = bikes.filter((b) => b.fleetLocationId === loc.id);
    verifiedFleetFacts.push(
      `Location "${loc.name}" (${loc.postcode}): ${locBikes.length} assigned bikes.`,
    );
  }

  // Forecasts clearly labelled as estimates
  const estimatedHours = Math.max(1, overdueOrAttention.length * 1.5);
  const estimatedWorkloadForecasts: string[] = [
    `Estimated workshop workload (assumption: ~1.5 hrs per flagged bike): ~${estimatedHours} technician hours to clear current backlog.`,
    `Forecasted next-30-day preventative cycle: group ${Math.max(1, Math.ceil(bikes.length / 2))} bikes into a single mobile workshop day to minimise travel fees.`,
  ];

  const recommendedActions: string[] = [];
  if (overdueOrAttention.length > 0) {
    recommendedActions.push(
      `Submit a grouped service request for ${overdueOrAttention.length} flagged asset(s) via Service Requests.`,
    );
  }
  if (openDefects.length > 0) {
    recommendedActions.push("Prioritise open brake/safety defects before returning assets to hire/use.");
  }
  if (recommendedActions.length === 0) {
    recommendedActions.push("Fleet condition is nominal; schedule next quarterly preventative inspection.");
  }

  return {
    organisationId: org.id,
    organisationName: org.name,
    verifiedFleetFacts,
    estimatedWorkloadForecasts,
    recommendedActions,
    disclaimer:
      "Fleet AI forecasts are planning estimates based on current passport records and disclosed assumptions. They do not replace physical mechanical inspections or automatically confirm bookings.",
  };
}
