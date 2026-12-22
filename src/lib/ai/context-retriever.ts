import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { getUserEntitlementSummary } from "@/lib/entitlements";
import {
  BookingRecord,
  CustomerCyclingProfile,
  DigitalBikePassport,
  UserRole,
} from "@/types/domain";

export interface AuthorisedAiContext {
  passport: DigitalBikePassport | null;
  cyclingProfile: CustomerCyclingProfile | null;
  membershipTier: string;
  remainingPlanVisits: number;
  recentBookings: BookingRecord[];
  accessDeniedReason?: string;
}

/**
 * Retrieves ONLY authorised context for the current user & requested passportId.
 * Prevents cross-customer and cross-organisation context leakage.
 */
export function retrieveAuthorisedContext(
  db: EcosystemDatabase,
  params: {
    userId?: string;
    userEmail?: string;
    userRole?: UserRole;
    passportId?: string;
  },
): AuthorisedAiContext {
  let passport: DigitalBikePassport | null = null;
  let accessDeniedReason: string | undefined;

  if (params.passportId) {
    const found = db.passports.find((p) => p.passportId === params.passportId);
    if (!found) {
      accessDeniedReason = "Requested Bike Passport not found.";
    } else if (!params.userId) {
      accessDeniedReason = "Authentication required to access registered Bike Passport context.";
    } else {
      const isOwner = found.ownerId === params.userId;
      const isStaff = params.userRole === "technician" || params.userRole === "admin";
      if (isOwner || isStaff) {
        passport = found;
      } else {
        accessDeniedReason = "Access denied: you do not own this Bike Passport.";
      }
    }
  }

  let cyclingProfile: CustomerCyclingProfile | null = null;
  if (params.userId) {
    const profile = (db.cyclingProfiles ?? []).find((p) => p.userId === params.userId);
    if (profile && profile.aiPersonalisationEnabled) {
      cyclingProfile = profile;
    }
  }

  const entitlementSummary = params.userId
    ? getUserEntitlementSummary(db, params.userId)
    : null;

  const recentBookings = params.userEmail
    ? db.bookings
        .filter((b) => b.payload.customerEmail.toLowerCase() === params.userEmail?.toLowerCase())
        .slice(-5)
    : [];

  return {
    passport,
    cyclingProfile,
    membershipTier: entitlementSummary?.membershipTier ?? "avorria-free",
    remainingPlanVisits: entitlementSummary?.totalRemainingVisits ?? 0,
    recentBookings,
    accessDeniedReason,
  };
}
