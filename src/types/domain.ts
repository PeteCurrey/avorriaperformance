export type BicycleType =
  | "road"
  | "gravel"
  | "mountain"
  | "e-bike"
  | "hybrid-commuter"
  | "time-trial"
  | "cargo-utility";

export type ServiceCategory =
  | "core-servicing"
  | "precision-repairs"
  | "performance-engineering"
  | "suspension";

export type PriceType = "fixed" | "from" | "quote";

export type CapabilityTier =
  | "routine-mobile"
  | "hydraulic-certified"
  | "suspension-specialist"
  | "ebike-diagnostics"
  | "workshop-build";

export interface ServiceExtra {
  id: string;
  name: string;
  pricePence: number;
  description: string;
  /** Adds to the visit length. */
  minutes?: number;
  /** Extras sharing a group are alternatives: only one can be picked or charged. */
  group?: string;
  /** Heading to show the extra under when a list is long. */
  section?: string;
}

export interface ServiceItem {
  slug: string;
  code: string;
  name: string;
  shortTagline: string;
  description: string;
  category: ServiceCategory;
  pricePence: number;
  priceType: PriceType;
  estimatedDurationMinutes: number;
  eligibleBicycleTypes: BicycleType[];
  requiredTechnicianCapability: CapabilityTier;
  capabilityVerifiedForLaunch: boolean;
  optionalExtras: ServiceExtra[];
  includedChecks: string[];
  serviceExclusions: string[];
  bookingEligible: boolean;
  published: boolean;
  featuredOnHome?: boolean;
  routePath: string;
  imageAssetId: string;
}

export type CoverageZone = "zone-a" | "zone-b" | "zone-c" | "out-of-area";

export interface ServiceArea {
  slug: string;
  name: string;
  region: "South Yorkshire" | "East Midlands";
  postcodePrefixes: string[];
  zone: CoverageZone;
  travelFeePence: number;
  minimumBookingPence: number;
  leadTimeDescription: string;
  summary: string;
  localContext: string;
  popularCorridors: string[];
  workshopNotes: string;
  published: boolean;
}

export type MembershipTierId = "avorria-free" | "avorria-plus" | "avorria-performance";

export interface MembershipPlan {
  id: MembershipTierId;
  slug: string;
  name: string;
  tagline: string;
  monthlyPricePence: number;
  annualPricePence: number;
  status: "active_free" | "proposed_stripe_gated";
  priorityWindow: string;
  labourDiscountPercent: number;
  includedAnnualChecks: number;
  features: string[];
  exclusions: string[];
  fairUseSummary: string;
}

export interface MembershipSubscriptionRecord {
  id: string;
  userId: string;
  tier: MembershipTierId;
  billingCycle: "free" | "monthly" | "annual";
  contractPricePence?: number;
  status: "active" | "pending_payment" | "past_due" | "cancelled";
  verifiedPayment: boolean;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  promoCodeApplied?: string;
  currentPeriodEnd: string;
  updatedAt: string;
}

export interface ServicePlanDefinition {
  slug: string;
  name: string;
  tagline: string;
  monthlyPricePence: number;
  annualPricePence: number;
  frequencyLabel: string;
  includedVisitsPerYear: number;
  eligibleBicycleTypes: BicycleType[];
  inclusions: string[];
  consumableExclusions: string[];
  additionalChargesNote: string;
  renewalRule: string;
}

export interface ServicePlanEntitlementRecord {
  id: string;
  userId: string;
  bicycleId?: string;
  planSlug: string;
  contractPricePence?: number;
  includedVisitsTotal: number;
  includedVisitsUsed: number;
  verifiedPayment: boolean;
  status: "active" | "pending_payment" | "past_due" | "cancelled" | "exhausted" | "expired";
  expiresAt: string;
  createdAt: string;
}

export interface EntitlementTransactionRecord {
  id: string;
  entitlementId: string;
  userId: string;
  bicycleId?: string;
  bookingReference?: string;
  transactionType: "allocate" | "redeem" | "reverse" | "expire";
  visitsDelta: number;
  notes: string;
  createdAt: string;
}

export interface SubscriptionInvoiceRecord {
  id: string;
  userId: string;
  stripeInvoiceId?: string;
  productType: "membership" | "service_plan";
  productName: string;
  amountPence: number;
  status: "paid" | "open" | "past_due" | "failed" | "void";
  createdAt: string;
}

export interface PromoCodeRecord {
  code: string;
  discountPercent: number;
  appliesTo: "membership" | "service_plan" | "all";
  active: boolean;
}

export interface AssetRecord {
  id: string;
  src: string;
  alt: string;
  category: "hero" | "service" | "workshop" | "performance" | "commercial" | "events";
  status: "provisional-generated" | "commissioned";
  license: string;
  notes: string;
}

export interface BookingRequestInput {
  postcode: string;
  serviceLocation: "home" | "workplace" | "other";
  addressLine: string;
  bikes: Array<{
    bicycleType: BicycleType;
    makeAndModel: string;
    serviceSlug: string;
    extraIds: string[];
    registeredBikeId?: string;
    /** A bike in the client's account. The server checks it's theirs. */
    savedBikeId?: string;
    label?: string;
  }>;
  additionalNotes?: string;
  /** Things to bring from the van shop, with the name and price from our own stock list. */
  shelf?: Array<{ id: string; name: string; pence: number }>;
  preferredDate: string;
  preferredWindow: "morning" | "midday" | "afternoon";
  /** An exact arrival time picked from the diary. */
  preferredTime?: string;
  /** Who we get the bike from. Missing means in person. */
  handover?: "meet" | "leave" | "reception";
  handoverNote?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  photoNames?: string[];
  acceptedTerms: boolean;
  /** Express request to start inside the 14-day cancellation period (2013 Regulations, reg. 36). */
  requestedEarlyStart: boolean;
  acceptedAdditionalWorkPolicy: boolean;
  /** Left out when we never asked, which means no reminders. */
  noReminders?: boolean;
}

export interface BookingRecord {
  /** Second half of the customer's private visit link. */
  visitKey?: string;
  source?: "website" | "chat" | "phone" | "fleet" | "reminder";
  /** Booked on a day the van was already nearby, so no call-out or travel. */
  joined?: boolean;
  /** A business customer's own order number. */
  po?: string;
  reference: string;
  createdAt: string;
  status: "pending_dispatch_review" | "assigned" | "in_progress" | "completed" | "cancelled";
  zone: CoverageZone;
  areaName: string;
  estimatedSubtotalPence: number;
  termsVersion: string;
  callOutPence: number;
  travelFeePence: number;
  estimatedTotalPence: number;
  estimatedDurationMinutes: number;
  paymentStatus: "not_charged_prelaunch" | "paid" | "refunded";
  assignedTechnicianId?: string;
  payload: BookingRequestInput;
}

export interface CommercialEnquiryInput {
  organisationName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  audienceType:
    | "employer-workplace"
    | "bicycle-retailer"
    | "cycling-club"
    | "event-organiser"
    | "commercial-fleet"
    | "delivery-utility";
  fleetSize: string;
  locations: string;
  bicycleTypes: string;
  requirements: string;
}

export interface CommercialEnquiryRecord {
  reference: string;
  createdAt: string;
  status: "received" | "scoped";
  payload: CommercialEnquiryInput;
}

export type UserRole = "customer" | "fleet_manager" | "technician" | "admin";

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  passwordHash: string;
  fleetOrganisationId?: string;
  createdAt: string;
}

export type ComponentCategory =
  | "Frame"
  | "Fork"
  | "Rear shock"
  | "Wheels"
  | "Tyres"
  | "Drivetrain"
  | "Chain"
  | "Cassette"
  | "Chainring"
  | "Cranks"
  | "Brakes"
  | "Brake pads"
  | "Rotors"
  | "Handlebars"
  | "Stem"
  | "Dropper post"
  | "Saddle"
  | "Pedals"
  | "Motor"
  | "Battery"
  | "Other accessories";

export interface PassportComponentItem {
  id: string;
  category: ComponentCategory | string;
  manufacturer?: string;
  model?: string;
  name: string;
  specification?: string;
  serialNumber?: string;
  installedDate: string;
  purchaseDate?: string;
  serviceIntervalLabel?: string;
  wearStatus: "optimal" | "monitor" | "replace_soon";
  photoUrls?: string[];
  replacementHistory?: Array<{ date: string; note: string }>;
}

export interface MaintenanceScheduleItem {
  id: string;
  title: string;
  componentCategory?: string;
  intervalType:
    | "time_based"
    | "usage_based"
    | "service_specific"
    | "technician_recommended";
  intervalDays?: number;
  intervalKm?: number;
  lastCompletedDate?: string;
  nextDueDate: string;
  sourceNote: string;
  status: "optimal" | "upcoming" | "overdue";
}

export interface OwnershipHistoryEntry {
  ownerLabel: string;
  acquiredAt: string;
  transferredAt?: string;
}

export interface PassportServiceEntry {
  recordId: string;
  date: string;
  serviceName: string;
  organisationName?: string;
  technicianId: string;
  technicianName: string;
  technicianCredential: string;
  workCompleted: string[];
  partsInstalled: Array<{ part: string; approvedByCustomer: boolean; costPence?: number }>;
  measurements: Array<{ label: string; value: string; status: "pass" | "monitor" | "action" }>;
  inspectionFindings?: string[];
  photoUrls?: string[];
  recommendations: string[];
  customerApprovedAt: string;
  signedOff: boolean;
  correctionNotes?: Array<{ date: string; authorId: string; note: string }>;
}

export interface DigitalBikePassport {
  passportId: string;
  ownerId: string;
  ownerReference: string;
  registrationStatus?: "draft" | "active";
  bicycleType: BicycleType;
  make: string;
  model: string;
  year: number;
  frameSize: string;
  frameColour?: string;
  serialNumberMasked: string;
  serialNumberHash?: string;
  purchaseDate?: string;
  purchaseRetailer?: string;
  purchasePricePence?: number;
  warrantyNote?: string;
  description?: string;
  isEbike?: boolean;
  ebikeClassification?: string;
  motorSpec?: string;
  batterySpec?: string;
  drivetrainSpec: string;
  brakeSpec: string;
  suspensionSpec?: string;
  tyreSetup: string;
  photoUrls: string[];
  documents?: Array<{ title: string; uploadedAt: string }>;
  componentInventory: PassportComponentItem[];
  maintenanceSchedules?: MaintenanceScheduleItem[];
  upgradeHistory: Array<{ date: string; title: string; notes: string }>;
  ownershipHistory?: OwnershipHistoryEntry[];
  maintenanceStatus: "optimal" | "due_soon" | "attention_required";
  nextRecommendedServiceDate: string;
  recommendedActions: string[];
  publicShareEnabled: boolean;
  fleetOrganisationId?: string;
  fleetAssetCode?: string;
  fleetStatus?: FleetAssetStatus;
  fleetLocationId?: string;
  fleetDepartment?: string;
  records: PassportServiceEntry[];
}

export type FleetAssetStatus =
  | "active"
  | "available"
  | "in_use"
  | "under_maintenance"
  | "awaiting_parts"
  | "out_of_service"
  | "retired"
  | "sold_transferred";

export type OrganisationMemberRole =
  | "owner"
  | "fleet_manager"
  | "operations_manager"
  | "read_only";

export interface OrganisationMember {
  id: string;
  organisationId: string;
  userId: string;
  userEmail: string;
  userName: string;
  role: OrganisationMemberRole;
  assignedLocationIds?: string[];
  createdAt: string;
}

export interface FleetLocation {
  id: string;
  organisationId: string;
  name: string;
  address: string;
  postcode: string;
  primaryContact?: string;
  contactPhone?: string;
  operatingNotes?: string;
}

export interface FleetAssetMovement {
  id: string;
  organisationId: string;
  passportId: string;
  fromLocationId?: string;
  toLocationId: string;
  movedByUserId: string;
  notes?: string;
  movedAt: string;
}

export interface FleetContract {
  id: string;
  organisationId: string;
  contractReference: string;
  structure: "per_bike_monthly" | "tiered_fleet" | "planned_maintenance" | "bespoke";
  status: "draft" | "active" | "renewal_due" | "expired" | "cancelled";
  billingFrequency: "monthly" | "annual" | "invoice_only";
  agreedPricePence: number;
  contractedBikeQuantity: number;
  includedVisitsTotal: number;
  includedVisitsUsed: number;
  labourDiscountPercent: number;
  startDate: string;
  renewalDate: string;
  slaSummary: string;
  exclusions: string;
}

export interface FleetServiceRequest {
  id: string;
  organisationId: string;
  locationId?: string;
  requestedByUserId: string;
  requestType: "single_inspection" | "individual_service" | "grouped_service" | "recurring_programme";
  passportIds: string[];
  serviceSlug: string;
  preferredDate: string;
  priorityNotes?: string;
  status: "pending_review" | "accepted" | "booking_confirmed" | "completed" | "declined";
  bookingReference?: string;
  contractEntitlementApplied?: boolean;
  createdAt: string;
}

export interface FleetNotification {
  id: string;
  organisationId: string;
  eventType: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface OwnershipTransferRequest {
  id: string;
  passportId: string;
  fromOwnerId: string;
  toEmail: string;
  status: "pending" | "accepted" | "cancelled";
  createdAt: string;
}

export interface FleetOrganisation {
  id: string;
  name: string;
  legalName?: string;
  businessType?: string;
  managerId: string;
  primaryContactName?: string;
  primaryContactEmail?: string;
  billingContactEmail?: string;
  billingAddress?: string;
  vatNumber?: string;
  accountStatus?: "onboarding" | "active" | "suspended" | "closed";
  stripeCustomerId?: string;
  internalNotes?: string; // AVORRIA Admin-only, never returned to customers
  locations: string[];
  contractTier: string;
  annualContractPence: number;
  collectedSpendPence: number;
}

export interface FleetDefectReport {
  id: string;
  fleetOrganisationId: string;
  passportId: string;
  reportedByUserId: string;
  severity: "low" | "medium" | "critical_grounded";
  description: string;
  downtimeHours: number;
  status: "open" | "scheduled" | "resolved";
  createdAt: string;
}

export type EventStatus =
  | "draft"
  | "published"
  | "registration_open"
  | "sold_out"
  | "cancelled"
  | "completed"
  | "archived";

export interface EventTicketType {
  id: string;
  name: string;
  pricePence: number;
  memberDiscountPercent: number;
  capacity: number;
  memberOnly?: boolean;
}

export interface AvorriaEvent {
  id: string;
  slug: string;
  title: string;
  category: "workshop-clinic" | "ride-out" | "suspension-lab" | "race-support";
  description: string;
  imageUrl: string;
  eventDate: string;
  endDate?: string;
  location: string;
  venue?: string;
  postcode?: string;
  capacity: number;
  pricePence: number;
  memberExclusive: boolean;
  partnerName?: string;
  published: boolean;
  status?: EventStatus;
  skillRequirement?: string;
  equipmentRequirement?: string;
  accessibilityNotes?: string;
  cancellationPolicy?: string;
  ticketTypes?: EventTicketType[];
  organiserIds?: string[];
  directCostPence?: number;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  ticketTypeId?: string;
  ticketTypeName?: string;
  quantity?: number;
  pricePaidPence?: number;
  discountAppliedPence?: number;
  paymentStatus?: "free" | "pending" | "paid" | "failed" | "refunded";
  ticketCode?: string;
  passportId?: string;
  checkedInAt?: string;
  checkedInBy?: string;
  status: "confirmed" | "waitlisted" | "cancelled";
  createdAt: string;
}

export interface EventFeedback {
  id: string;
  eventId: string;
  userId: string;
  rating: number;
  comments?: string;
  technicalIssueNoted?: string;
  createdAt: string;
}

export interface CorporateEventEnquiry {
  id: string;
  organisationName: string;
  contactName: string;
  contactEmail: string;
  eventCategory: string;
  estimatedParticipants: number;
  preferredDate?: string;
  requirements: string;
  status: "received" | "quoted" | "approved" | "declined";
  createdAt: string;
}

export type OperationalRole =
  | "operations_admin"
  | "workshop_manager"
  | "engineer"
  | "quality_reviewer"
  | "parts_manager";

export type JobStatus =
  | "request_received"
  | "awaiting_review"
  | "awaiting_customer_approval"
  | "ready_to_schedule"
  | "scheduled"
  | "assigned"
  | "in_progress"
  | "awaiting_parts"
  | "awaiting_customer_decision"
  | "quality_inspection"
  | "ready_for_collection_delivery"
  | "completed"
  | "closed"
  | "cancelled";

export type InspectionOutcome =
  | "pass"
  | "advisory"
  | "fail"
  | "not_applicable"
  | "not_inspected";

export interface JobInspectionItem {
  id: string;
  area: string;
  label: string;
  outcome: InspectionOutcome;
  notes?: string;
  safetyCritical?: boolean;
  resolved?: boolean;
  recordedBy?: string;
  recordedAt?: string;
}

export interface JobVariation {
  id: string;
  jobId: string;
  reason: string;
  description: string;
  partsPence: number;
  labourPence: number;
  additionalTotalPence: number;
  status: "pending" | "approved" | "rejected" | "expired";
  expiresAt?: string;
  decidedBy?: string;
  decidedAt?: string;
  createdAt: string;
}

export interface JobQualityReview {
  id: string;
  jobId: string;
  reviewerId: string;
  reviewerName: string;
  decision: "approved" | "rejected";
  comments: string;
  createdAt: string;
}

export interface WorkshopResource {
  id: string;
  name: string;
  resourceType: "workshop_bay" | "mobile_unit";
  locationName: string;
  active: boolean;
}

export interface InventoryItem {
  id: string;
  sku: string;
  manufacturer: string;
  description: string;
  category: string;
  costPricePence: number;
  sellingPricePence: number;
  physicalStock: number;
  reservedStock: number;
  orderedStock: number;
  reorderThreshold: number;
  storageLocation: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  jobId?: string;
  movementType: "reserve" | "allocate" | "return" | "goods_received" | "adjust";
  quantity: number;
  actorId: string;
  notes: string;
  createdAt: string;
}

export interface PurchaseRequest {
  id: string;
  itemId?: string;
  sku: string;
  description: string;
  supplierName: string;
  quantity: number;
  unitCostPence: number;
  status: "pending_approval" | "approved" | "ordered" | "received" | "rejected";
  requestedBy: string;
  approvedBy?: string;
  createdAt: string;
}

export interface EngineeringJob {
  id: string;
  jobReference: string;
  originType: "booking" | "fleet_request" | "event" | "direct_enquiry" | "internal";
  originReference?: string;
  customerId?: string;
  organisationId?: string;
  customerName: string;
  customerContact?: string;
  passportId?: string;
  bikeLabel: string;
  serviceSlug: string;
  serviceName: string;
  serviceCategory: string;
  deliveryMode: "mobile" | "workshop";
  locationAddress: string;
  postcode?: string;
  assignedEngineerId?: string;
  resourceId?: string;
  scheduledDate?: string;
  scheduledWindow?: string;
  estimatedDurationMinutes: number;
  actualMinutes?: number;
  priority: "low" | "normal" | "high" | "urgent";
  status: JobStatus;
  statusHistory: Array<{
    fromStatus?: JobStatus;
    toStatus: JobStatus;
    changedBy: string;
    reason: string;
    changedAt: string;
  }>;
  inspections: JobInspectionItem[];
  safetyFlagged: boolean;
  qcRequired: boolean;
  qcStatus: "not_required" | "pending" | "approved" | "rejected";
  qcReviews: JobQualityReview[];
  variations: JobVariation[];
  allocatedParts: Array<{
    itemId?: string;
    sku?: string;
    partName: string;
    quantity: number;
    unitCostPence: number;
    unitSellPricePence: number;
    customerSupplied?: boolean;
  }>;
  technicianNotes: string;
  internalNotes?: string; // Never exposed to customers
  customerSummary?: string;
  quotedLabourPence: number;
  additionalLabourPence: number;
  partsRevenuePence: number;
  partsCostPence: number;
  travelFeePence: number;
  discountPence: number;
  entitlementCoveredPence: number;
  collectedAmountPence: number;
  createdAt: string;
  updatedAt: string;
}

export interface OperationalNotification {
  id: string;
  recipientUserId?: string;
  organisationId?: string;
  jobReference?: string;
  eventType: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface EngineerJob {
  id: string;
  bookingReference: string;
  technicianId: string;
  customerName: string;
  postcode: string;
  passportId?: string;
  bikeLabel: string;
  serviceName: string;
  scheduledDate: string;
  window: string;
  status: "assigned" | "in_progress" | "awaiting_signoff" | "completed";
  checklist: Array<{ item: string; completed: boolean }>;
  partsUsed: Array<{ part: string; costPence: number }>;
  voiceNotesRaw: string;
  structuredReport?: string;
  recommendations: string[];
  customerSignedOffAt?: string;
}

export type AiAssistantType =
  | "bike-doctor"
  | "service-advisor"
  | "maintenance-assistant"
  | "bike-builder"
  | "suspension-advisor"
  | "workshop-assistant"
  | "service-reporting";

export interface AiDiagnosticResult {
  id: string;
  conversationId?: string;
  assistantType: AiAssistantType;
  passportId?: string;
  mode: "deterministic_grounded" | "llm_connected";
  summary: string;
  confirmedFactsFromRecord: string[];
  customerSuppliedContext: string[];
  aiEstimatesAndCauses: string[];
  possibleCauses: string[];
  recommendedNextSteps: string[];
  compatibilityNote?: string;
  recommendedServiceSlug?: string;
  safetyWarning?: string;
  escalateToTechnician: boolean;
  confidence: "verified_record" | "high" | "medium" | "estimate_only";
  createdAt: string;
}

export interface CustomerCyclingProfile {
  userId: string;
  primaryDiscipline?: string;
  ridingFrequency?: string;
  typicalTerrain?: string;
  riderWeightKg?: number;
  performancePriorities?: string;
  preferredRidingStyle?: string;
  experienceLevel?: string;
  preferredMaintenanceApproach?: string;
  aiPersonalisationEnabled: boolean;
  updatedAt: string;
}

export interface AiRecommendationRecord {
  id: string;
  userId: string;
  passportId?: string;
  category:
    | "maintenance"
    | "suspension"
    | "drivetrain"
    | "brakes"
    | "ebike"
    | "upgrade"
    | "safety";
  description: string;
  supportingEvidence: string[];
  sourceProvenance:
    | "maintenance_schedule"
    | "service_record"
    | "component_inventory"
    | "customer_input"
    | "ai_analysis";
  confidence: "verified_record" | "high" | "medium" | "estimate_only";
  priority: "informational" | "recommended" | "attention_required" | "safety_critical";
  status: "active" | "acknowledged" | "dismissed" | "completed" | "expired";
  recommendedServiceSlug?: string;
  reviewByDate?: string;
  createdAt: string;
}

export interface AiConversationMessage {
  id: string;
  role: "user" | "assistant";
  assistantType: AiAssistantType;
  content: string;
  confidence?: string;
  createdAt: string;
}

export interface AiConversationRecord {
  id: string;
  userId: string;
  passportId?: string;
  bikeLabel?: string;
  title: string;
  messages: AiConversationMessage[];
  updatedAt: string;
}

export interface AiUsageTransaction {
  id: string;
  userId: string;
  billingPeriod: string; // YYYY-MM
  assistantType: AiAssistantType;
  membershipTier: MembershipTierId | "anonymous";
  estimatedCostPence: number;
  createdAt: string;
}

export interface AiPlatformConfig {
  enabledCapabilities: Record<AiAssistantType, boolean>;
  monthlyAllowances: Record<MembershipTierId, number>;
  capabilityMinTier: Record<AiAssistantType, MembershipTierId>;
  safetyEscalationEnabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: UserRole | "system";
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
