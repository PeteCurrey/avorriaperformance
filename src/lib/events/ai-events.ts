import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { AvorriaEvent } from "@/types/domain";

export interface EventRecommendationItem {
  eventId: string;
  slug: string;
  title: string;
  matchReason: string;
  preEventMaintenanceNote?: string;
  requiresOrganiserConfirmation: boolean;
}

/**
 * AI Event Intelligence:
 * Recommends published events using disclosed criteria (customer interests,
 * declared experience level, and Bike Passport maintenance status).
 * Never infers physical fitness/health and never auto-registers customers.
 */
export function recommendEventsForCustomer(
  db: EcosystemDatabase,
  params: {
    userId: string;
    declaredInterests?: string[];
  },
): EventRecommendationItem[] {
  const published = db.events.filter(
    (e) => e.published && e.status !== "cancelled" && e.status !== "archived",
  );
  const userBikes = db.passports.filter((p) => p.ownerId === params.userId);
  const hasMtb = userBikes.some((b) => b.bicycleType === "mountain");
  const hasAttentionBike = userBikes.some((b) => b.maintenanceStatus !== "optimal");
  const interests = (params.declaredInterests ?? []).map((i) => i.toLowerCase());

  return published.map((evt: AvorriaEvent) => {
    const reasons: string[] = [];
    if (evt.category === "suspension-lab" && hasMtb) {
      reasons.push("Matches your registered mountain bike passport");
    }
    if (
      interests.some(
        (i) => evt.category.includes(i) || evt.title.toLowerCase().includes(i),
      )
    ) {
      reasons.push("Matches your declared event interests");
    }
    if (reasons.length === 0) {
      reasons.push(`Open ${evt.category.replace("-", " ")} session in ${evt.location}`);
    }

    return {
      eventId: evt.id,
      slug: evt.slug,
      title: evt.title,
      matchReason: reasons.join("; "),
      preEventMaintenanceNote: hasAttentionBike
        ? "One of your registered bicycles is flagged for maintenance — consider a pre-event Essential Check."
        : undefined,
      requiresOrganiserConfirmation: Boolean(evt.skillRequirement),
    };
  });
}
