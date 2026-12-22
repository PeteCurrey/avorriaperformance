import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { getAvailableStock } from "@/lib/operations/inventory";

export interface FinancialReportOptions {
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  vatRatePercent?: number; // Configurable (0% if non-VAT registered, 20% UK standard)
}

export interface ChannelBreakdown {
  channel: string;
  grossSalesPence: number;
  discountsPence: number;
  refundsPence: number;
  vatPence: number;
  netRevenuePence: number;
  cogsPence: number;
  grossProfitPence: number;
  collectedCashPence: number;
  bookedOrCommittedPence: number;
}

export interface UnifiedCommercialReport {
  period: { startDate: string; endDate: string; vatRatePercent: number };
  today: {
    date: string;
    bookingsCount: number;
    completedJobsCount: number;
    collectedPaymentsPence: number;
  };
  financialPerformance: {
    grossSalesPence: number;
    discountsPence: number;
    refundsPence: number;
    vatPositionPence: number;
    netRevenueExVatPence: number;
    cogsPence: number;
    grossProfitPence: number;
    grossMarginPercent: number;
    operatingExpensesPence: number;
    operatingProfitPence: number;
    collectedCashPence: number;
    bookedUncollectedPipelinePence: number;
    contractedRecurringArrPence: number;
  };
  channels: ChannelBreakdown[];
  inventoryProfitability: {
    totalSkus: number;
    totalUnitsInStock: number;
    inventoryCostValuationPence: number;
    inventoryRetailValuationPence: number;
    potentialGrossMarginPence: number;
    purchaseOrderExposurePence: number;
    lowStockSkus: Array<{ sku: string; description: string; available: number; threshold: number }>;
    deadStockSkus: Array<{ sku: string; description: string; stock: number }>;
    skuBreakdown: Array<{
      sku: string;
      manufacturer: string;
      description: string;
      physicalStock: number;
      costPricePence: number;
      sellingPricePence: number;
      marginPercent: number;
      totalCostValuePence: number;
    }>;
  };
  workshopProfitability: {
    totalJobs: number;
    completedJobs: number;
    invoicedOrAuthorisedPence: number;
    collectedJobRevenuePence: number;
    quotedLabourValuePence: number;
    partsCostPence: number;
    grossContributionPence: number;
    engineerUtilisation: Array<{
      engineerId: string;
      engineerName: string;
      assignedJobs: number;
      completedJobs: number;
      authorisedRevenuePence: number;
    }>;
    resourceUtilisation: Array<{
      resourceId: string;
      resourceName: string;
      resourceType: string;
      assignedJobs: number;
    }>;
  };
  customerIntelligence: {
    totalCustomers: number;
    activeRegisteredBikes: number;
    repeatCustomers: number;
    repeatRatePercent: number;
    averageTransactionValuePence: number;
    averageCustomerLifetimeValuePence: number;
    paidMembershipsCount: number;
    membershipConversionPercent: number;
  };
  kpiDefinitions: Array<{ kpi: string; source: string; formula: string }>;
}

function inDateRange(isoDate: string | undefined, start: string, end: string): boolean {
  if (!isoDate) return true;
  const day = isoDate.slice(0, 10);
  return day >= start && day <= end;
}

export function extractVatFromGross(grossPence: number, vatRatePercent: number): {
  vatPence: number;
  netPence: number;
} {
  if (vatRatePercent <= 0 || grossPence <= 0) {
    return { vatPence: 0, netPence: grossPence };
  }
  const divisor = 1 + vatRatePercent / 100;
  const netPence = Math.round(grossPence / divisor);
  const vatPence = grossPence - netPence;
  return { vatPence, netPence };
}

export function buildUnifiedCommercialReport(
  db: EcosystemDatabase,
  options: FinancialReportOptions = {},
): UnifiedCommercialReport {
  const todayStr = new Date().toISOString().slice(0, 10);
  const startDate = options.startDate ?? "2026-01-01";
  const endDate = options.endDate ?? "2027-12-31";
  const vatRatePercent = options.vatRatePercent ?? 20;

  // 1. Workshop & Mobile Engineering Jobs
  const jobs = (db.engineeringJobs ?? []).filter((j) =>
    inDateRange(j.createdAt, startDate, endDate),
  );
  const mobileJobs = jobs.filter((j) => j.deliveryMode === "mobile");
  const workshopJobs = jobs.filter((j) => j.deliveryMode === "workshop");

  const sumJobChannel = (label: string, list: typeof jobs): ChannelBreakdown => {
    const gross = list.reduce(
      (s, j) => s + j.quotedLabourPence + j.additionalLabourPence + j.partsRevenuePence + j.travelFeePence,
      0,
    );
    const discounts = list.reduce((s, j) => s + j.discountPence + j.entitlementCoveredPence, 0);
    const collected = list.reduce((s, j) => s + j.collectedAmountPence, 0);
    const cogs = list.reduce((s, j) => s + j.partsCostPence, 0);
    const netCollectable = Math.max(0, collected);
    const { vatPence, netPence } = extractVatFromGross(netCollectable, vatRatePercent);
    return {
      channel: label,
      grossSalesPence: gross,
      discountsPence: discounts,
      refundsPence: 0,
      vatPence,
      netRevenuePence: netPence,
      cogsPence: cogs,
      grossProfitPence: netPence - cogs,
      collectedCashPence: collected,
      bookedOrCommittedPence: Math.max(0, gross - discounts - collected),
    };
  };

  // 2. Memberships & Service Plans (Collected Invoices vs Contracted ARR)
  const invoices = (db.invoices ?? []).filter((i) =>
    inDateRange(i.createdAt, startDate, endDate),
  );
  const paidInvoices = invoices.filter((i) => i.status === "paid");
  const memCollected = paidInvoices.reduce((s, i) => s + i.amountPence, 0);
  const memVat = extractVatFromGross(memCollected, vatRatePercent);
  const membershipChannel: ChannelBreakdown = {
    channel: "Memberships & Service Plans",
    grossSalesPence: memCollected,
    discountsPence: 0,
    refundsPence: 0,
    vatPence: memVat.vatPence,
    netRevenuePence: memVat.netPence,
    cogsPence: 0,
    grossProfitPence: memVat.netPence,
    collectedCashPence: memCollected,
    bookedOrCommittedPence: 0,
  };

  // 3. Events & Ticketing
  const regs = db.eventRegistrations.filter((r) => inDateRange(r.createdAt, startDate, endDate));
  const paidRegs = regs.filter((r) => r.paymentStatus === "paid");
  const refundedRegs = regs.filter((r) => r.paymentStatus === "refunded");
  const evtGross = paidRegs.reduce((s, r) => s + (r.pricePaidPence ?? 0) + (r.discountAppliedPence ?? 0), 0);
  const evtDiscounts = paidRegs.reduce((s, r) => s + (r.discountAppliedPence ?? 0), 0);
  const evtRefunds = refundedRegs.reduce((s, r) => s + (r.pricePaidPence ?? 0), 0);
  const evtCollected = Math.max(0, paidRegs.reduce((s, r) => s + (r.pricePaidPence ?? 0), 0) - evtRefunds);
  const evtCosts = db.events.reduce((s, e) => s + (e.directCostPence ?? 0), 0);
  const evtVat = extractVatFromGross(evtCollected, vatRatePercent);
  const eventsChannel: ChannelBreakdown = {
    channel: "Events & Ticketing",
    grossSalesPence: evtGross,
    discountsPence: evtDiscounts,
    refundsPence: evtRefunds,
    vatPence: evtVat.vatPence,
    netRevenuePence: evtVat.netPence,
    cogsPence: evtCosts,
    grossProfitPence: evtVat.netPence - evtCosts,
    collectedCashPence: evtCollected,
    bookedOrCommittedPence: 0,
  };

  // 4. Fleet Contracts
  const fleetCollected = db.fleets.reduce((s, f) => s + f.collectedSpendPence, 0);
  const fleetContracted = (db.fleetContracts ?? [])
    .filter((c) => c.status === "active")
    .reduce((s, c) => s + c.agreedPricePence, 0);
  const fleetVat = extractVatFromGross(fleetCollected, vatRatePercent);
  const fleetChannel: ChannelBreakdown = {
    channel: "Fleet Contracts",
    grossSalesPence: fleetCollected,
    discountsPence: 0,
    refundsPence: 0,
    vatPence: fleetVat.vatPence,
    netRevenuePence: fleetVat.netPence,
    cogsPence: 0,
    grossProfitPence: fleetVat.netPence,
    collectedCashPence: fleetCollected,
    bookedOrCommittedPence: Math.max(0, fleetContracted - fleetCollected),
  };

  const channels: ChannelBreakdown[] = [
    sumJobChannel("Mobile Servicing", mobileJobs),
    sumJobChannel("Workshop Servicing", workshopJobs),
    membershipChannel,
    eventsChannel,
    fleetChannel,
  ];

  const grossSalesPence = channels.reduce((s, c) => s + c.grossSalesPence, 0);
  const discountsPence = channels.reduce((s, c) => s + c.discountsPence, 0);
  const refundsPence = channels.reduce((s, c) => s + c.refundsPence, 0);
  const vatPositionPence = channels.reduce((s, c) => s + c.vatPence, 0);
  const netRevenueExVatPence = channels.reduce((s, c) => s + c.netRevenuePence, 0);
  const cogsPence = channels.reduce((s, c) => s + c.cogsPence, 0);
  const grossProfitPence = netRevenueExVatPence - cogsPence;
  const collectedCashPence = channels.reduce((s, c) => s + c.collectedCashPence, 0);
  const bookedUncollectedPipelinePence = channels.reduce(
    (s, c) => s + c.bookedOrCommittedPence,
    0,
  );

  // 5. Inventory Profitability
  const items = db.inventoryItems ?? [];
  const movements = db.inventoryMovements ?? [];
  const purchaseRequests = db.purchaseRequests ?? [];

  const inventoryCostValuationPence = items.reduce(
    (s, i) => s + i.costPricePence * i.physicalStock,
    0,
  );
  const inventoryRetailValuationPence = items.reduce(
    (s, i) => s + i.sellingPricePence * i.physicalStock,
    0,
  );
  const purchaseOrderExposurePence = purchaseRequests
    .filter((p) => p.status === "approved" || p.status === "ordered")
    .reduce((s, p) => s + p.unitCostPence * p.quantity, 0);

  const lowStockSkus = items
    .filter((i) => getAvailableStock(i) <= i.reorderThreshold)
    .map((i) => ({
      sku: i.sku,
      description: i.description,
      available: getAvailableStock(i),
      threshold: i.reorderThreshold,
    }));

  const deadStockSkus = items
    .filter(
      (i) =>
        i.physicalStock > 0 &&
        !movements.some((m) => m.itemId === i.id && m.movementType === "allocate"),
    )
    .map((i) => ({ sku: i.sku, description: i.description, stock: i.physicalStock }));

  const skuBreakdown = items.map((i) => ({
    sku: i.sku,
    manufacturer: i.manufacturer,
    description: i.description,
    physicalStock: i.physicalStock,
    costPricePence: i.costPricePence,
    sellingPricePence: i.sellingPricePence,
    marginPercent:
      i.sellingPricePence > 0
        ? Math.round(((i.sellingPricePence - i.costPricePence) / i.sellingPricePence) * 100)
        : 0,
    totalCostValuePence: i.costPricePence * i.physicalStock,
  }));

  // 6. Workshop Utilisation
  const engineers = db.users.filter((u) => u.role === "technician" || u.role === "admin");
  const engineerUtilisation = engineers.map((eng) => {
    const engJobs = jobs.filter((j) => j.assignedEngineerId === eng.id);
    return {
      engineerId: eng.id,
      engineerName: eng.name,
      assignedJobs: engJobs.length,
      completedJobs: engJobs.filter((j) => j.status === "completed" || j.status === "closed").length,
      authorisedRevenuePence: engJobs.reduce(
        (s, j) => s + j.quotedLabourPence + j.additionalLabourPence + j.partsRevenuePence,
        0,
      ),
    };
  });

  const resourceUtilisation = (db.workshopResources ?? []).map((r) => ({
    resourceId: r.id,
    resourceName: r.name,
    resourceType: r.resourceType,
    assignedJobs: jobs.filter((j) => j.resourceId === r.id).length,
  }));

  // 7. Customer Intelligence
  const customers = db.users.filter((u) => u.role === "customer");
  const repeatCustomers = customers.filter(
    (c) => db.passports.filter((p) => p.ownerId === c.id).length > 1,
  ).length;
  const paidMemberships = db.memberships.filter(
    (m) => m.verifiedPayment && m.status === "active" && m.tier !== "avorria-free",
  );
  const totalTxCount = paidInvoices.length + paidRegs.length + jobs.filter((j) => j.collectedAmountPence > 0).length;

  return {
    period: { startDate, endDate, vatRatePercent },
    today: {
      date: todayStr,
      bookingsCount: db.bookings.filter((b) => b.createdAt.slice(0, 10) === todayStr).length,
      completedJobsCount: jobs.filter(
        (j) =>
          (j.status === "completed" || j.status === "closed") &&
          j.updatedAt.slice(0, 10) === todayStr,
      ).length,
      collectedPaymentsPence: paidInvoices
        .filter((i) => i.createdAt.slice(0, 10) === todayStr)
        .reduce((s, i) => s + i.amountPence, 0),
    },
    financialPerformance: {
      grossSalesPence,
      discountsPence,
      refundsPence,
      vatPositionPence,
      netRevenueExVatPence,
      cogsPence,
      grossProfitPence,
      grossMarginPercent:
        netRevenueExVatPence > 0
          ? Math.round((grossProfitPence / netRevenueExVatPence) * 100)
          : 0,
      operatingExpensesPence: 0, // Only recorded operating expenses count
      operatingProfitPence: grossProfitPence,
      collectedCashPence,
      bookedUncollectedPipelinePence,
      contractedRecurringArrPence: fleetContracted,
    },
    channels,
    inventoryProfitability: {
      totalSkus: items.length,
      totalUnitsInStock: items.reduce((s, i) => s + i.physicalStock, 0),
      inventoryCostValuationPence,
      inventoryRetailValuationPence,
      potentialGrossMarginPence: inventoryRetailValuationPence - inventoryCostValuationPence,
      purchaseOrderExposurePence,
      lowStockSkus,
      deadStockSkus,
      skuBreakdown,
    },
    workshopProfitability: {
      totalJobs: jobs.length,
      completedJobs: jobs.filter((j) => j.status === "completed" || j.status === "closed").length,
      invoicedOrAuthorisedPence: jobs.reduce(
        (s, j) => s + j.quotedLabourPence + j.additionalLabourPence + j.partsRevenuePence,
        0,
      ),
      collectedJobRevenuePence: jobs.reduce((s, j) => s + j.collectedAmountPence, 0),
      quotedLabourValuePence: jobs.reduce((s, j) => s + j.quotedLabourPence, 0),
      partsCostPence: jobs.reduce((s, j) => s + j.partsCostPence, 0),
      grossContributionPence: jobs.reduce(
        (s, j) => s + j.quotedLabourPence + j.additionalLabourPence + (j.partsRevenuePence - j.partsCostPence),
        0,
      ),
      engineerUtilisation,
      resourceUtilisation,
    },
    customerIntelligence: {
      totalCustomers: customers.length,
      activeRegisteredBikes: db.passports.length,
      repeatCustomers,
      repeatRatePercent:
        customers.length > 0 ? Math.round((repeatCustomers / customers.length) * 100) : 0,
      averageTransactionValuePence:
        totalTxCount > 0 ? Math.round(collectedCashPence / totalTxCount) : 0,
      averageCustomerLifetimeValuePence:
        customers.length > 0 ? Math.round(collectedCashPence / customers.length) : 0,
      paidMembershipsCount: paidMemberships.length,
      membershipConversionPercent:
        customers.length > 0 ? Math.round((paidMemberships.length / customers.length) * 100) : 0,
    },
    kpiDefinitions: [
      {
        kpi: "Net Revenue (Ex-VAT)",
        source: "Collected Invoices, Paid Event Tickets, Collected Fleet & Job Payments",
        formula: "ROUND(Collected_Gross / (1 + VAT_Rate))",
      },
      {
        kpi: "Gross Profit",
        source: "Net Revenue minus Recorded Parts COGS & Direct Event Costs",
        formula: "Net_Revenue_Ex_VAT - COGS",
      },
      {
        kpi: "Booked Pipeline",
        source: "Uncollected Engineering Jobs & Active Fleet Contract Commitments",
        formula: "SUM(Authorised_Job_Value - Collected) + SUM(Active_Fleet_Contracts - Collected)",
      },
    ],
  };
}
