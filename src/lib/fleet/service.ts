import crypto from "crypto";
import {
  createNewPassportId,
  EcosystemDatabase,
  hashSerialNumber,
  maskSerialNumber,
} from "@/lib/ecosystem-store";
import { lookupPostcodeArea } from "@/lib/booking-calculator";
import {
  BicycleType,
  DigitalBikePassport,
  FleetAssetStatus,
  FleetContract,
  FleetLocation,
  FleetOrganisation,
  FleetServiceRequest,
  OrganisationMember,
  OrganisationMemberRole,
} from "@/types/domain";

export type FleetAction =
  | "view"
  | "manage_assets"
  | "manage_locations"
  | "submit_request"
  | "manage_users"
  | "manage_contracts";

const ROLE_PERMISSIONS: Record<OrganisationMemberRole, FleetAction[]> = {
  owner: [
    "view",
    "manage_assets",
    "manage_locations",
    "submit_request",
    "manage_users",
    "manage_contracts",
  ],
  fleet_manager: ["view", "manage_assets", "manage_locations", "submit_request"],
  operations_manager: ["view", "submit_request"],
  read_only: ["view"],
};

export function hasFleetPermission(
  memberRole: OrganisationMemberRole | "admin",
  action: FleetAction,
): boolean {
  if (memberRole === "admin") return true;
  return ROLE_PERMISSIONS[memberRole]?.includes(action) ?? false;
}

export function resolveUserFleetContext(
  db: EcosystemDatabase,
  userId: string,
  userRole: string,
  requestedOrgId?: string,
): {
  organisation: FleetOrganisation | null;
  memberRole: OrganisationMemberRole | "admin" | null;
  member: OrganisationMember | null;
} {
  if (userRole === "admin") {
    const org = requestedOrgId
      ? db.fleets.find((f) => f.id === requestedOrgId) ?? null
      : db.fleets[0] ?? null;
    return { organisation: org, memberRole: org ? "admin" : null, member: null };
  }

  const members = db.organisationMembers ?? [];
  const membership = requestedOrgId
    ? members.find((m) => m.userId === userId && m.organisationId === requestedOrgId)
    : members.find((m) => m.userId === userId);

  if (membership) {
    const org = db.fleets.find((f) => f.id === membership.organisationId) ?? null;
    return { organisation: org, memberRole: org ? membership.role : null, member: membership };
  }

  // Fallback to legacy managerId
  const legacyOrg = db.fleets.find((f) => f.managerId === userId) ?? null;
  if (legacyOrg) {
    return { organisation: legacyOrg, memberRole: "owner", member: null };
  }

  return { organisation: null, memberRole: null, member: null };
}

export function sanitizeOrganisationForCustomer(org: FleetOrganisation): FleetOrganisation {
  const clone = { ...org };
  delete clone.internalNotes;
  return clone;
}

export function pushFleetNotification(
  db: EcosystemDatabase,
  organisationId: string,
  eventType: string,
  message: string,
): void {
  db.fleetNotifications = db.fleetNotifications ?? [];
  db.fleetNotifications.unshift({
    id: `not-${crypto.randomBytes(3).toString("hex")}`,
    organisationId,
    eventType,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export interface CsvImportRow {
  rowNumber: number;
  assetCode: string;
  make: string;
  model: string;
  year: number;
  bicycleType: BicycleType;
  frameSize: string;
  frameColour?: string;
  serialNumber: string;
  locationName?: string;
  department?: string;
}

export interface CsvPreviewResult {
  validRows: CsvImportRow[];
  errors: Array<{ rowNumber: number; error: string }>;
}

const VALID_BIKE_TYPES = new Set<BicycleType>([
  "road",
  "gravel",
  "mountain",
  "e-bike",
  "hybrid-commuter",
  "time-trial",
  "cargo-utility",
]);

export function previewFleetCsvImport(
  db: EcosystemDatabase,
  csvText: string,
): CsvPreviewResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: [{ rowNumber: 1, error: "CSV must include a header row and at least one bike row." }],
    };
  }

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  const requiredCols = ["assetcode", "make", "model", "year", "bicycletype", "framesize", "serialnumber"];
  for (const col of requiredCols) {
    if (idx(col) === -1) {
      return {
        validRows: [],
        errors: [{ rowNumber: 1, error: `Missing required CSV column: ${col}` }],
      };
    }
  }

  const validRows: CsvImportRow[] = [];
  const errors: Array<{ rowNumber: number; error: string }> = [];
  const seenSerialHashes = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    const rowNum = i + 1;
    const assetCode = cols[idx("assetcode")] ?? "";
    const make = cols[idx("make")] ?? "";
    const model = cols[idx("model")] ?? "";
    const year = Number(cols[idx("year")]);
    const bicycleType = (cols[idx("bicycletype")] ?? "") as BicycleType;
    const frameSize = cols[idx("framesize")] ?? "";
    const serialNumber = cols[idx("serialnumber")] ?? "";
    const frameColour = idx("framecolour") >= 0 ? cols[idx("framecolour")] : undefined;
    const locationName = idx("locationname") >= 0 ? cols[idx("locationname")] : undefined;
    const department = idx("department") >= 0 ? cols[idx("department")] : undefined;

    if (!assetCode || !make || !model || !frameSize || serialNumber.length < 4) {
      errors.push({ rowNumber: rowNum, error: "Missing mandatory asset, make, model, size, or serial." });
      continue;
    }
    if (!Number.isInteger(year) || year < 1990 || year > 2030) {
      errors.push({ rowNumber: rowNum, error: `Invalid model year: ${cols[idx("year")]}` });
      continue;
    }
    if (!VALID_BIKE_TYPES.has(bicycleType)) {
      errors.push({ rowNumber: rowNum, error: `Invalid bicycleType: ${bicycleType}` });
      continue;
    }

    const serialHash = hashSerialNumber(serialNumber);
    if (seenSerialHashes.has(serialHash)) {
      errors.push({ rowNumber: rowNum, error: `Duplicate serial number in CSV: ${serialNumber}` });
      continue;
    }
    const existingDup = db.passports.find(
      (p) => p.serialNumberHash === serialHash && p.registrationStatus !== "draft",
    );
    if (existingDup) {
      errors.push({
        rowNumber: rowNum,
        error: `Serial already registered on passport ${existingDup.passportId}`,
      });
      continue;
    }

    seenSerialHashes.add(serialHash);
    validRows.push({
      rowNumber: rowNum,
      assetCode,
      make,
      model,
      year,
      bicycleType,
      frameSize,
      frameColour,
      serialNumber,
      locationName,
      department,
    });
  }

  return { validRows, errors };
}

export function commitFleetCsvImport(
  db: EcosystemDatabase,
  params: {
    organisation: FleetOrganisation;
    actorUserId: string;
    csvText: string;
  },
): { ok: boolean; importedCount: number; createdPassports: DigitalBikePassport[]; errors: Array<{ rowNumber: number; error: string }> } {
  const preview = previewFleetCsvImport(db, params.csvText);
  if (preview.errors.length > 0 || preview.validRows.length === 0) {
    return {
      ok: false,
      importedCount: 0,
      createdPassports: [],
      errors: preview.errors,
    };
  }

  const orgLocations = (db.fleetLocations ?? []).filter(
    (l) => l.organisationId === params.organisation.id,
  );
  const nextDate = new Date();
  nextDate.setMonth(nextDate.getMonth() + 6);
  const nextIso = nextDate.toISOString().slice(0, 10);

  const created: DigitalBikePassport[] = [];
  for (const row of preview.validRows) {
    const matchedLoc = row.locationName
      ? orgLocations.find((l) => l.name.toLowerCase() === row.locationName?.toLowerCase())
      : orgLocations[0];

    const passport: DigitalBikePassport = {
      passportId: createNewPassportId(),
      ownerId: params.organisation.managerId,
      ownerReference: params.organisation.name,
      registrationStatus: "active",
      bicycleType: row.bicycleType,
      make: row.make,
      model: row.model,
      year: row.year,
      frameSize: row.frameSize,
      frameColour: row.frameColour,
      serialNumberMasked: maskSerialNumber(row.serialNumber),
      serialNumberHash: hashSerialNumber(row.serialNumber),
      isEbike: row.bicycleType === "e-bike",
      drivetrainSpec: "Fleet Standard Spec",
      brakeSpec: "Fleet Hydraulic Disc",
      tyreSetup: "Fleet Tubeless / Standard",
      photoUrls: ["/images/service-complete.jpg"],
      componentInventory: [],
      upgradeHistory: [],
      maintenanceStatus: "optimal",
      nextRecommendedServiceDate: nextIso,
      recommendedActions: [],
      publicShareEnabled: true,
      fleetOrganisationId: params.organisation.id,
      fleetAssetCode: row.assetCode,
      fleetStatus: "available",
      fleetLocationId: matchedLoc?.id,
      fleetDepartment: row.department,
      records: [],
    };
    db.passports.push(passport);
    created.push(passport);
  }

  pushFleetNotification(
    db,
    params.organisation.id,
    "bulk_import_completed",
    `Bulk onboarded ${created.length} fleet bicycles with permanent Bike Passports.`,
  );

  return { ok: true, importedCount: created.length, createdPassports: created, errors: [] };
}

export function transferFleetAssetLocation(
  db: EcosystemDatabase,
  params: {
    organisationId: string;
    passportId: string;
    toLocationId: string;
    movedByUserId: string;
    notes?: string;
  },
): { ok: boolean; error?: string; location?: FleetLocation } {
  const bike = db.passports.find(
    (p) => p.passportId === params.passportId && p.fleetOrganisationId === params.organisationId,
  );
  if (!bike) {
    return { ok: false, error: "Fleet bicycle not found in this organisation." };
  }

  const targetLoc = (db.fleetLocations ?? []).find(
    (l) => l.id === params.toLocationId && l.organisationId === params.organisationId,
  );
  if (!targetLoc) {
    return { ok: false, error: "Target location not found in this organisation." };
  }

  const fromLocationId = bike.fleetLocationId;
  bike.fleetLocationId = targetLoc.id;

  db.fleetMovements = db.fleetMovements ?? [];
  db.fleetMovements.unshift({
    id: `mov-${crypto.randomBytes(4).toString("hex")}`,
    organisationId: params.organisationId,
    passportId: bike.passportId,
    fromLocationId,
    toLocationId: targetLoc.id,
    movedByUserId: params.movedByUserId,
    notes: params.notes,
    movedAt: new Date().toISOString(),
  });

  return { ok: true, location: targetLoc };
}

export function getLocationCoverageInfo(postcode: string) {
  return lookupPostcodeArea(postcode);
}

export function submitFleetServiceRequest(
  db: EcosystemDatabase,
  params: {
    organisationId: string;
    requestedByUserId: string;
    requestType: FleetServiceRequest["requestType"];
    passportIds: string[];
    serviceSlug: string;
    preferredDate: string;
    locationId?: string;
    priorityNotes?: string;
    useContractEntitlement?: boolean;
  },
): { ok: boolean; error?: string; request?: FleetServiceRequest } {
  const orgBikes = db.passports.filter(
    (p) => p.fleetOrganisationId === params.organisationId && params.passportIds.includes(p.passportId),
  );
  if (orgBikes.length !== params.passportIds.length || orgBikes.length === 0) {
    return { ok: false, error: "One or more selected bicycles do not belong to your organisation." };
  }

  let contractApplied = false;
  if (params.useContractEntitlement) {
    const contract: FleetContract | undefined = (db.fleetContracts ?? []).find(
      (c) =>
        c.organisationId === params.organisationId &&
        c.status === "active" &&
        c.includedVisitsUsed + orgBikes.length <= c.includedVisitsTotal,
    );
    if (!contract) {
      return {
        ok: false,
        error: "No active fleet contract has sufficient remaining visit entitlement.",
      };
    }
    contract.includedVisitsUsed += orgBikes.length;
    contractApplied = true;
  }

  db.fleetServiceRequests = db.fleetServiceRequests ?? [];
  const req: FleetServiceRequest = {
    id: `fsr-${crypto.randomBytes(4).toString("hex")}`,
    organisationId: params.organisationId,
    locationId: params.locationId,
    requestedByUserId: params.requestedByUserId,
    requestType: params.requestType,
    passportIds: params.passportIds,
    serviceSlug: params.serviceSlug,
    preferredDate: params.preferredDate,
    priorityNotes: params.priorityNotes,
    status: "pending_review",
    contractEntitlementApplied: contractApplied,
    createdAt: new Date().toISOString(),
  };

  db.fleetServiceRequests.unshift(req);
  pushFleetNotification(
    db,
    params.organisationId,
    "service_request_received",
    `Service request ${req.id} submitted for ${orgBikes.length} bike(s). Pending AVORRIA dispatch confirmation.`,
  );

  return { ok: true, request: req };
}

export function updateFleetAssetStatus(
  db: EcosystemDatabase,
  params: {
    organisationId: string;
    passportId: string;
    fleetStatus: FleetAssetStatus;
  },
): { ok: boolean; error?: string; bike?: DigitalBikePassport } {
  const bike = db.passports.find(
    (p) => p.passportId === params.passportId && p.fleetOrganisationId === params.organisationId,
  );
  if (!bike) {
    return { ok: false, error: "Fleet bicycle not found in this organisation." };
  }
  bike.fleetStatus = params.fleetStatus;
  if (params.fleetStatus === "out_of_service") {
    bike.maintenanceStatus = "attention_required";
    pushFleetNotification(
      db,
      params.organisationId,
      "asset_out_of_service",
      `Asset ${bike.fleetAssetCode ?? bike.passportId} marked out of service.`,
    );
  }
  return { ok: true, bike };
}
