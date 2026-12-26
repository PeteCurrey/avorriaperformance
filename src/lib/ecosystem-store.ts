import { promises as fs } from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import {
  AiConversationRecord,
  AiPlatformConfig,
  AiRecommendationRecord,
  AiUsageTransaction,
  AuditLogEntry,
  AvorriaEvent,
  BookingRecord,
  CommercialEnquiryRecord,
  CorporateEventEnquiry,
  CustomerCyclingProfile,
  DigitalBikePassport,
  EngineerJob,
  EngineeringJob,
  EntitlementTransactionRecord,
  EventFeedback,
  EventRegistration,
  FleetAssetMovement,
  FleetContract,
  FleetDefectReport,
  FleetLocation,
  FleetNotification,
  FleetOrganisation,
  FleetServiceRequest,
  InventoryItem,
  InventoryMovement,
  MembershipPlan,
  MembershipSubscriptionRecord,
  OperationalNotification,
  OrganisationMember,
  OwnershipTransferRequest,
  PassportServiceEntry,
  PromoCodeRecord,
  PurchaseRequest,
  ServicePlanDefinition,
  ServicePlanEntitlementRecord,
  SubscriptionInvoiceRecord,
  UserAccount,
  UserRole,
  WorkshopResource,
} from "@/types/domain";
import { hashPassword } from "@/lib/auth";
import { isDemoMode, isHosted } from "@/lib/runtime-mode";
import { MEMBERSHIP_PLANS } from "@/data/memberships";
import { SERVICE_PLANS } from "@/data/service-plans";

const RUNTIME_DIR = isHosted()
  ? path.join(os.tmpdir(), "avorria-runtime")
  : path.join(process.cwd(), "data", "runtime");
const DB_FILE = path.join(RUNTIME_DIR, "ecosystem.json");

export interface EcosystemDatabase {
  users: UserAccount[];
  passports: DigitalBikePassport[];
  ownershipTransfers: OwnershipTransferRequest[];
  memberships: MembershipSubscriptionRecord[];
  servicePlanEntitlements: ServicePlanEntitlementRecord[];
  entitlementTransactions?: EntitlementTransactionRecord[];
  invoices?: SubscriptionInvoiceRecord[];
  promoCodes?: PromoCodeRecord[];
  processedStripeEvents?: string[];
  membershipPlanConfigs?: MembershipPlan[];
  servicePlanConfigs?: ServicePlanDefinition[];
  cyclingProfiles?: CustomerCyclingProfile[];
  aiConversations?: AiConversationRecord[];
  aiRecommendations?: AiRecommendationRecord[];
  aiUsageTransactions?: AiUsageTransaction[];
  aiConfig?: AiPlatformConfig;
  fleets: FleetOrganisation[];
  organisationMembers?: OrganisationMember[];
  fleetLocations?: FleetLocation[];
  fleetMovements?: FleetAssetMovement[];
  fleetContracts?: FleetContract[];
  fleetServiceRequests?: FleetServiceRequest[];
  fleetNotifications?: FleetNotification[];
  fleetDefects: FleetDefectReport[];
  events: AvorriaEvent[];
  eventRegistrations: EventRegistration[];
  eventFeedback?: EventFeedback[];
  corporateEventEnquiries?: CorporateEventEnquiry[];
  engineerJobs: EngineerJob[];
  engineeringJobs?: EngineeringJob[];
  workshopResources?: WorkshopResource[];
  inventoryItems?: InventoryItem[];
  inventoryMovements?: InventoryMovement[];
  purchaseRequests?: PurchaseRequest[];
  operationalNotifications?: OperationalNotification[];
  bookings: BookingRecord[];
  enquiries: CommercialEnquiryRecord[];
  auditLogs: AuditLogEntry[];
}

/** Hosted deployments get the catalogue data but none of the demo people, bikes or fleets. */
function buildSeedDatabase(): EcosystemDatabase {
  const seed = buildDemoDatabase();
  if (isDemoMode()) return seed;
  return {
    ...seed,
    users: [],
    passports: [],
    memberships: [],
    servicePlanEntitlements: [],
    ownershipTransfers: [],
    fleets: [],
    organisationMembers: [],
    fleetLocations: [],
    fleetContracts: [],
    fleetNotifications: [],
    fleetServiceRequests: [],
    events: [],
    engineerJobs: [],
    engineeringJobs: [],
    operationalNotifications: [],
  };
}

function buildDemoDatabase(): EcosystemDatabase {
  const defaultPasswordHash = hashPassword("AvorriaDemo2026!");

  return {
    users: [
      {
        id: "usr-customer-1",
        email: "rider@avorria.co.uk",
        name: "Alex Mercer",
        phone: "07700900111",
        role: "customer",
        passwordHash: defaultPasswordHash,
        createdAt: "2026-11-01T09:00:00Z",
      },
      {
        id: "usr-fleet-1",
        email: "fleet@avorria.co.uk",
        name: "Claire Hollis",
        phone: "01142001000",
        role: "fleet_manager",
        fleetOrganisationId: "fleet-peak-hire",
        passwordHash: defaultPasswordHash,
        createdAt: "2026-11-01T09:00:00Z",
      },
      {
        id: "usr-tech-1",
        email: "tech@avorria.co.uk",
        name: "Marcus Vance",
        phone: "07700900222",
        role: "technician",
        passwordHash: defaultPasswordHash,
        createdAt: "2026-11-01T09:00:00Z",
      },
      {
        id: "usr-admin-1",
        email: "admin@avorria.co.uk",
        name: "Avorria Operations",
        phone: "01142009999",
        role: "admin",
        passwordHash: defaultPasswordHash,
        createdAt: "2026-11-01T09:00:00Z",
      },
    ],
    passports: [
      {
        passportId: "AV-BIKE-1001",
        ownerId: "usr-customer-1",
        ownerReference: "Verified Owner (Sheffield)",
        bicycleType: "road",
        make: "Factor",
        model: "OSTRO VAM",
        year: 2025,
        frameSize: "54cm",
        serialNumberMasked: "FCT-****-8821",
        purchaseDate: "2025-03-14",
        warrantyNote: "Factor 5-year frame warranty registered",
        drivetrainSpec: "Shimano Ultegra Di2 R8170 12-Speed · 52/36T · 11-30T",
        brakeSpec: "Shimano Ultegra Hydraulic Disc · 160mm F / 140mm R",
        tyreSetup: "28mm Continental GP5000 S TR Tubeless · 68 PSI F / 72 PSI R",
        photoUrls: ["/images/service-complete.jpg"],
        componentInventory: [
          { id: "cmp-1", category: "Chain", name: "Shimano CN-M8100", installedDate: "2026-08-10", wearStatus: "optimal" },
          { id: "cmp-2", category: "Brake Pads", name: "Shimano L05A-RF Resin", installedDate: "2026-12-15", wearStatus: "optimal" },
          { id: "cmp-3", category: "Rear Tyre", name: "GP5000 S TR 28mm", installedDate: "2026-04-02", wearStatus: "monitor" },
        ],
        upgradeHistory: [
          { date: "2026-06-12", title: "Hot-Melt Wax Chain Conversion", notes: "Ultrasonic strip and precision wax prep" },
        ],
        maintenanceStatus: "optimal",
        nextRecommendedServiceDate: "2027-06-15",
        recommendedActions: [
          "Inspect rear tyre tread depth in ~1,000 km",
          "Refresh tubeless sealant in March 2027",
        ],
        publicShareEnabled: true,
        records: [
          {
            recordId: "SRV-2026-014",
            date: "2026-12-15",
            serviceName: "Complete Service",
            technicianId: "usr-tech-1",
            technicianName: "Marcus Vance",
            technicianCredential: "Cytech Level 3 / Hydraulic Certified",
            workCompleted: [
              "Off-bike ultrasonic drivetrain degrease & hot-wax chain prep",
              "Bottom bracket & headset bearing inspection and re-grease",
              "Derailleur hanger aligned within 0.5mm tolerance",
              "Front & rear hydraulic brake bleed (Shimano mineral oil)",
            ],
            partsInstalled: [
              { part: "Shimano L05A-RF Resin Disc Pads (Pair)", approvedByCustomer: true, costPence: 2800 },
            ],
            measurements: [
              { label: "Chain Wear", value: "0.25% (Pass)", status: "pass" },
              { label: "Front Rotor Thickness", value: "1.72 mm (Min 1.50 mm)", status: "pass" },
              { label: "Rear Tyre Tread", value: "Monitor in ~1,000 km", status: "monitor" },
            ],
            recommendations: ["Monitor rear tyre centre tread before spring sportive block."],
            customerApprovedAt: "2026-12-15T11:20:00Z",
            signedOff: true,
          },
        ],
      },
      {
        passportId: "AV-BIKE-1002",
        ownerId: "usr-customer-1",
        ownerReference: "Verified Owner (Sheffield)",
        bicycleType: "mountain",
        make: "Santa Cruz",
        model: "Hightower CC",
        year: 2024,
        frameSize: "Large",
        serialNumberMasked: "SCZ-****-4410",
        drivetrainSpec: "SRAM X0 Eagle Transmission AXS · 32T · 10-52T",
        brakeSpec: "SRAM Maven Silver · 200mm F / 180mm R",
        suspensionSpec: "Fox 36 Factory Grip2 150mm · Fox Float X Factory 145mm",
        tyreSetup: "Maxxis Assegai / DHR II 29×2.4 Tubeless · 23 PSI F / 26 PSI R",
        photoUrls: ["/images/service-suspension.jpg"],
        componentInventory: [
          { id: "cmp-4", category: "Fork", name: "Fox 36 Factory 150mm", installedDate: "2024-05-01", wearStatus: "replace_soon" },
          { id: "cmp-5", category: "Shock", name: "Fox Float X Factory", installedDate: "2024-05-01", wearStatus: "optimal" },
        ],
        upgradeHistory: [],
        maintenanceStatus: "due_soon",
        nextRecommendedServiceDate: "2027-01-20",
        recommendedActions: [
          "Fork lower-leg service due (50-hour interval reached)",
          "Check rear linkage pivot torque",
        ],
        publicShareEnabled: true,
        records: [],
      },
      {
        passportId: "AV-FLEET-201",
        ownerId: "usr-fleet-1",
        ownerReference: "Peak Trail Hire Fleet",
        bicycleType: "e-bike",
        make: "Specialized",
        model: "Turbo Levo Comp Alloy",
        year: 2025,
        frameSize: "S4 (Large)",
        serialNumberMasked: "WSBC-****-9902",
        drivetrainSpec: "SRAM GX Eagle · 34T · 11-50T",
        brakeSpec: "SRAM Code R · 200mm F / 200mm R",
        suspensionSpec: "Fox 36 Rhythm 160mm · Fox Float X Performance 150mm",
        tyreSetup: "Butcher / Eliminator Grid Trail 29/27.5 · 25 PSI F / 28 PSI R",
        photoUrls: ["/images/service-complete.jpg"],
        componentInventory: [
          { id: "cmp-6", category: "Drive Unit", name: "Specialized 2.2 (Brose)", installedDate: "2025-02-01", wearStatus: "optimal" },
        ],
        upgradeHistory: [],
        maintenanceStatus: "attention_required",
        nextRecommendedServiceDate: "2026-12-28",
        recommendedActions: ["Replace rear brake pads and inspect rotor runout"],
        publicShareEnabled: true,
        fleetOrganisationId: "fleet-peak-hire",
        fleetAssetCode: "PTH-EBIKE-01",
        records: [],
      },
    ],
    ownershipTransfers: [],
    memberships: [
      {
        id: "mem-1",
        userId: "usr-customer-1",
        tier: "avorria-free",
        billingCycle: "free",
        status: "active",
        verifiedPayment: true,
        currentPeriodEnd: "2099-12-31T23:59:59Z",
        updatedAt: "2026-11-01T09:00:00Z",
      },
    ],
    servicePlanEntitlements: [],
    entitlementTransactions: [],
    invoices: [],
    promoCodes: [
      { code: "AVLAUNCH10", discountPercent: 10, appliesTo: "all", active: true },
    ],
    processedStripeEvents: [],
    membershipPlanConfigs: MEMBERSHIP_PLANS,
    servicePlanConfigs: SERVICE_PLANS,
    cyclingProfiles: [],
    aiConversations: [],
    aiRecommendations: [],
    aiUsageTransactions: [],
    aiConfig: {
      enabledCapabilities: {
        "bike-doctor": true,
        "service-advisor": true,
        "maintenance-assistant": true,
        "bike-builder": true,
        "suspension-advisor": true,
        "workshop-assistant": true,
        "service-reporting": true,
      },
      monthlyAllowances: {
        "avorria-free": 10,
        "avorria-plus": 60,
        "avorria-performance": 250,
      },
      capabilityMinTier: {
        "bike-doctor": "avorria-free",
        "service-advisor": "avorria-free",
        "maintenance-assistant": "avorria-free",
        "bike-builder": "avorria-plus",
        "suspension-advisor": "avorria-plus",
        "workshop-assistant": "avorria-free",
        "service-reporting": "avorria-free",
      },
      safetyEscalationEnabled: true,
    },
    fleets: [
      {
        id: "fleet-peak-hire",
        name: "Peak Trail Hire & Guiding",
        legalName: "Peak Trail Hire Ltd",
        businessType: "Bike Hire & Trail Centre",
        managerId: "usr-fleet-1",
        primaryContactName: "Claire Hollis",
        primaryContactEmail: "fleet@avorria.co.uk",
        billingContactEmail: "accounts@peaktrailhire.example.co.uk",
        billingAddress: "Hope Valley Hub, Bamford, S33 0EB",
        accountStatus: "active",
        internalNotes: "Key launch B2B partner — Hope Valley & Fox Valley.",
        locations: ["Hope Valley Hub (S33)", "Sheffield Fox Valley (S36)"],
        contractTier: "Commercial Fleet Preventative — 12-Bike Tier",
        annualContractPence: 480000,
        collectedSpendPence: 145000,
      },
    ],
    organisationMembers: [
      {
        id: "om-1",
        organisationId: "fleet-peak-hire",
        userId: "usr-fleet-1",
        userEmail: "fleet@avorria.co.uk",
        userName: "Claire Hollis",
        role: "owner",
        createdAt: "2026-11-01T09:00:00Z",
      },
    ],
    fleetLocations: [
      {
        id: "loc-hope-valley",
        organisationId: "fleet-peak-hire",
        name: "Hope Valley Hub",
        address: "Station Road, Bamford",
        postcode: "S33 0EB",
        primaryContact: "Claire Hollis",
        contactPhone: "01142001000",
        operatingNotes: "Trailhead hire fleet base",
      },
      {
        id: "loc-fox-valley",
        organisationId: "fleet-peak-hire",
        name: "Sheffield Fox Valley",
        address: "Fox Valley Way, Stocksbridge",
        postcode: "S36 2AB",
        primaryContact: "Claire Hollis",
        operatingNotes: "Zone A Sheffield North hub",
      },
    ],
    fleetMovements: [],
    fleetContracts: [
      {
        id: "ctr-peak-2026",
        organisationId: "fleet-peak-hire",
        contractReference: "AV-CTR-PEAK-2026",
        structure: "tiered_fleet",
        status: "active",
        billingFrequency: "annual",
        agreedPricePence: 480000,
        contractedBikeQuantity: 12,
        includedVisitsTotal: 24,
        includedVisitsUsed: 4,
        labourDiscountPercent: 15,
        startDate: "2026-11-01",
        renewalDate: "2027-11-01",
        slaSummary: "48-hour priority fleet response across S33 & S36",
        exclusions: "Replacement tyres, brake pads, chains, cassettes and crash damage.",
      },
    ],
    fleetServiceRequests: [],
    fleetNotifications: [
      {
        id: "not-1",
        organisationId: "fleet-peak-hire",
        eventType: "maintenance_due",
        message: "Asset PTH-EBIKE-01 (AV-FLEET-201) has an open medium brake defect.",
        read: false,
        createdAt: "2026-12-20T14:35:00Z",
      },
    ],
    fleetDefects: [
      {
        id: "def-1",
        fleetOrganisationId: "fleet-peak-hire",
        passportId: "AV-FLEET-201",
        reportedByUserId: "usr-fleet-1",
        severity: "medium",
        description: "Rear brake lever bite point spongy after wet gritstone descent.",
        downtimeHours: 6,
        status: "open",
        createdAt: "2026-12-20T14:30:00Z",
      },
    ],
    events: [
      {
        id: "evt-1",
        slug: "peak-suspension-setup-lab-january",
        title: "Peak District Suspension Setup & Trailside Clinic",
        category: "suspension-lab",
        description:
          "Hands-on sag, rebound, compression and volume-spacer calibration clinic hosted by Avorria Performance technicians alongside our Sprinter L3H2 workshop.",
        imageUrl: "/images/service-suspension.jpg",
        eventDate: "2027-01-24T09:30:00Z",
        location: "Ladybower / Bamford Hub, Derbyshire",
        venue: "Bamford Station Trailhead",
        postcode: "S33 0EB",
        capacity: 16,
        pricePence: 2500,
        memberExclusive: false,
        partnerName: "Avorria Performance Lab",
        published: true,
        status: "registration_open",
        skillRequirement: "All trail & MTB riders welcome",
        equipmentRequirement: "Bring your own mountain bike and helmet",
        accessibilityNotes: "Step-free trailhead apron access",
        cancellationPolicy: "Full refund up to 48 hours prior to clinic start.",
        ticketTypes: [
          { id: "tkt-std-1", name: "Standard Rider Pass", pricePence: 2500, memberDiscountPercent: 20, capacity: 16 },
        ],
        organiserIds: ["usr-tech-1", "usr-admin-1"],
        directCostPence: 12000,
      },
      {
        id: "evt-2",
        slug: "sheffield-spring-sportive-prep-evening",
        title: "Spring Sportive Drivetrain & Tubeless Workshop",
        category: "workshop-clinic",
        description:
          "Evening technical briefing on hot-melt chain waxing, tubeless puncture recovery and pre-event safety checks.",
        imageUrl: "/images/service-essential.jpg",
        eventDate: "2027-02-12T18:30:00Z",
        location: "Kelham Island, Sheffield",
        venue: "Kelham Engineering Space",
        postcode: "S3 8RY",
        capacity: 24,
        pricePence: 0,
        memberExclusive: true,
        partnerName: "Avorria Sheffield Hub",
        published: true,
        status: "registration_open",
        skillRequirement: "Open to all road, gravel and commuter riders",
        equipmentRequirement: "No bike required (demonstration stand provided)",
        cancellationPolicy: "Free cancellation anytime to release waitlist spot.",
        ticketTypes: [
          { id: "tkt-mem-2", name: "Member Pass", pricePence: 0, memberDiscountPercent: 0, capacity: 24, memberOnly: true },
        ],
        organiserIds: ["usr-tech-1", "usr-admin-1"],
        directCostPence: 8000,
      },
    ],
    eventRegistrations: [],
    eventFeedback: [],
    corporateEventEnquiries: [],
    engineerJobs: [
      {
        id: "job-101",
        bookingReference: "AV-DEMO01",
        technicianId: "usr-tech-1",
        customerName: "Alex Mercer",
        postcode: "S10 3AB",
        passportId: "AV-BIKE-1002",
        bikeLabel: "Santa Cruz Hightower CC (2024)",
        serviceName: "Suspension Setup & Lower-Leg Service",
        scheduledDate: "2026-12-23",
        window: "Morning (08:30 – 11:30)",
        status: "assigned",
        checklist: [
          { item: "Verify stanchion & wiper seal condition", completed: false },
          { item: "Drop fork lowers, flush bath oil & clean foam rings", completed: false },
          { item: "Calibrate sag, rebound and compression baseline", completed: false },
          { item: "Torque axle, brake calliper & stem fasteners", completed: false },
        ],
        partsUsed: [],
        voiceNotesRaw: "",
        recommendations: [],
      },
    ],
    workshopResources: [
      {
        id: "res-sprinter-01",
        name: "Sprinter L3H2 Mobile Unit 01",
        resourceType: "mobile_unit",
        locationName: "South Yorkshire & East Midlands",
        active: true,
      },
      {
        id: "res-bay-01",
        name: "Sheffield Workshop Bay 01",
        resourceType: "workshop_bay",
        locationName: "Sheffield Hub",
        active: true,
      },
    ],
    engineeringJobs: [
      {
        id: "job-101",
        jobReference: "AV-JOB-101",
        originType: "booking",
        originReference: "AV-DEMO01",
        customerId: "usr-customer-1",
        customerName: "Alex Mercer",
        customerContact: "rider@avorria.co.uk",
        passportId: "AV-BIKE-1002",
        bikeLabel: "2024 Santa Cruz Hightower CC",
        serviceSlug: "suspension",
        serviceName: "Suspension Setup & Lower-Leg Service",
        serviceCategory: "suspension",
        deliveryMode: "mobile",
        locationAddress: "Sheffield S10",
        postcode: "S10 3AB",
        assignedEngineerId: "usr-tech-1",
        resourceId: "res-sprinter-01",
        scheduledDate: "2026-12-23",
        scheduledWindow: "morning",
        estimatedDurationMinutes: 60,
        priority: "normal",
        status: "assigned",
        statusHistory: [
          {
            toStatus: "assigned",
            changedBy: "usr-admin-1",
            reason: "Initial dispatch assignment to Marcus Vance",
            changedAt: "2026-12-22T10:00:00Z",
          },
        ],
        inspections: [
          {
            id: "ins-1",
            area: "Suspension",
            label: "Stanchion & dust wiper seal condition",
            outcome: "not_inspected",
            safetyCritical: true,
          },
          {
            id: "ins-2",
            area: "Braking system",
            label: "Brake pad wear & rotor alignment",
            outcome: "not_inspected",
            safetyCritical: true,
          },
          {
            id: "ins-3",
            area: "Fasteners & torque",
            label: "Axle, brake calliper & stem torque verification",
            outcome: "not_inspected",
            safetyCritical: true,
          },
        ],
        safetyFlagged: false,
        qcRequired: true,
        qcStatus: "pending",
        qcReviews: [],
        variations: [],
        allocatedParts: [],
        technicianNotes: "",
        internalNotes: "Confirm Fox 36 50-hour interval on arrival.",
        quotedLabourPence: 8900,
        additionalLabourPence: 0,
        partsRevenuePence: 0,
        partsCostPence: 0,
        travelFeePence: 0,
        discountPence: 0,
        entitlementCoveredPence: 0,
        collectedAmountPence: 0,
        createdAt: "2026-12-22T10:00:00Z",
        updatedAt: "2026-12-22T10:00:00Z",
      },
    ],
    inventoryItems: [],
    inventoryMovements: [],
    purchaseRequests: [],
    operationalNotifications: [],
    bookings: [],
    enquiries: [],
    auditLogs: [],
  };
}

async function ensureDir() {
  await fs.mkdir(RUNTIME_DIR, { recursive: true });
}

export async function readEcosystemDb(): Promise<EcosystemDatabase> {
  await ensureDir();
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as EcosystemDatabase;
    const seed = buildSeedDatabase();
    const events = (parsed.events ?? seed.events).map((evt) => {
      const seedEvt = seed.events.find((s) => s.id === evt.id);
      return seedEvt ? { ...seedEvt, ...evt, organiserIds: evt.organiserIds ?? seedEvt.organiserIds, ticketTypes: evt.ticketTypes ?? seedEvt.ticketTypes } : evt;
    });
    return {
      ...seed,
      ...parsed,
      events,
      organisationMembers: parsed.organisationMembers ?? seed.organisationMembers,
      fleetLocations: parsed.fleetLocations ?? seed.fleetLocations,
      fleetContracts: parsed.fleetContracts ?? seed.fleetContracts,
      fleetNotifications: parsed.fleetNotifications ?? seed.fleetNotifications,
      fleetServiceRequests: parsed.fleetServiceRequests ?? seed.fleetServiceRequests,
      aiConfig: parsed.aiConfig ?? seed.aiConfig,
      eventFeedback: parsed.eventFeedback ?? seed.eventFeedback,
      corporateEventEnquiries: parsed.corporateEventEnquiries ?? seed.corporateEventEnquiries,
      workshopResources: parsed.workshopResources ?? seed.workshopResources,
      engineeringJobs: parsed.engineeringJobs ?? seed.engineeringJobs,
      inventoryItems: parsed.inventoryItems ?? seed.inventoryItems,
      inventoryMovements: parsed.inventoryMovements ?? seed.inventoryMovements,
      purchaseRequests: parsed.purchaseRequests ?? seed.purchaseRequests,
      operationalNotifications: parsed.operationalNotifications ?? seed.operationalNotifications,
    };
  } catch {
    const seed = buildSeedDatabase();
    try {
      await fs.writeFile(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    } catch {
      // Read-only filesystem fallback: return seeded data without failing SSR
    }
    return seed;
  }
}

export async function writeEcosystemDb(db: EcosystemDatabase): Promise<void> {
  await ensureDir();
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

export async function appendAuditLog(
  db: EcosystemDatabase,
  entry: Omit<AuditLogEntry, "id" | "createdAt">,
): Promise<void> {
  db.auditLogs.push({
    ...entry,
    id: `aud-${crypto.randomBytes(4).toString("hex")}`,
    createdAt: new Date().toISOString(),
  });
}

export function hashSerialNumber(serial: string): string {
  return crypto
    .createHash("sha256")
    .update(serial.trim().toUpperCase())
    .digest("hex");
}

export function maskSerialNumber(serial: string): string {
  const clean = serial.trim().toUpperCase();
  if (clean.length <= 4) return "****";
  return `${clean.slice(0, 3)}-****-${clean.slice(-4)}`;
}

export function computeMaintenanceScheduleStatus(nextDueDate: string): "optimal" | "upcoming" | "overdue" {
  const due = new Date(nextDueDate).getTime();
  const now = Date.now();
  const thirtyDays = 1000 * 60 * 60 * 24 * 30;
  if (due < now) return "overdue";
  if (due - now <= thirtyDays) return "upcoming";
  return "optimal";
}

export function createNewPassportId(): string {
  return `AV-BIKE-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export function sanitizePassportForPublic(passport: DigitalBikePassport) {
  return {
    passportId: passport.passportId,
    bicycleType: passport.bicycleType,
    make: passport.make,
    model: passport.model,
    year: passport.year,
    frameSize: passport.frameSize,
    frameColour: passport.frameColour,
    isEbike: passport.isEbike,
    ebikeClassification: passport.ebikeClassification,
    drivetrainSpec: passport.drivetrainSpec,
    brakeSpec: passport.brakeSpec,
    suspensionSpec: passport.suspensionSpec,
    tyreSetup: passport.tyreSetup,
    photoUrls: passport.photoUrls,
    componentInventory: passport.componentInventory.map((c) => ({
      id: c.id,
      category: c.category,
      name: c.name,
      wearStatus: c.wearStatus,
    })),
    maintenanceStatus: passport.maintenanceStatus,
    nextRecommendedServiceDate: passport.nextRecommendedServiceDate,
    upgradeHistory: passport.upgradeHistory,
    records: passport.records.map((r) => ({
      recordId: r.recordId,
      date: r.date,
      serviceName: r.serviceName,
      organisationName: r.organisationName ?? "Avorria Performance",
      technicianCredential: r.technicianCredential,
      workCompleted: r.workCompleted,
      measurements: r.measurements,
      signedOff: r.signedOff,
    })),
    privacyNotice:
      "Personal owner contact details, serial numbers, purchase pricing, and addresses are redacted on public QR passport views.",
  };
}

export async function registerCustomerUser(params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role?: UserRole;
}): Promise<{ user?: UserAccount; error?: string }> {
  const db = await readEcosystemDb();
  const normalized = params.email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
    return { error: "An account with this email already exists." };
  }

  const user: UserAccount = {
    id: `usr-${crypto.randomBytes(4).toString("hex")}`,
    email: normalized,
    name: params.name.trim(),
    phone: params.phone?.trim(),
    role: params.role ?? "customer",
    passwordHash: hashPassword(params.password),
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  db.memberships.push({
    id: `mem-${crypto.randomBytes(4).toString("hex")}`,
    userId: user.id,
    tier: "avorria-free",
    billingCycle: "free",
    status: "active",
    verifiedPayment: true,
    currentPeriodEnd: "2099-12-31T23:59:59Z",
    updatedAt: new Date().toISOString(),
  });

  await appendAuditLog(db, {
    actorId: user.id,
    actorRole: user.role,
    action: "user_registered",
    entityType: "user",
    entityId: user.id,
  });

  await writeEcosystemDb(db);
  return { user };
}

export async function addServiceEntryToPassport(
  db: EcosystemDatabase,
  passportId: string,
  entry: PassportServiceEntry,
): Promise<boolean> {
  const bike = db.passports.find((p) => p.passportId === passportId);
  if (!bike) return false;
  bike.records.unshift(entry);
  bike.maintenanceStatus = "optimal";
  const next = new Date();
  next.setMonth(next.getMonth() + 6);
  bike.nextRecommendedServiceDate = next.toISOString().slice(0, 10);
  return true;
}
