import crypto from "crypto";
import { EcosystemDatabase } from "@/lib/ecosystem-store";
import { EngineeringJob, InventoryItem, PurchaseRequest } from "@/types/domain";

const stockLocks = new Map<string, Promise<unknown>>();

export async function withStockLock<T>(itemId: string, fn: () => Promise<T>): Promise<T> {
  const prev = stockLocks.get(itemId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  stockLocks.set(itemId, prev.then(() => current));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (stockLocks.get(itemId) === current) {
      stockLocks.delete(itemId);
    }
  }
}

export function getAvailableStock(item: InventoryItem): number {
  return Math.max(0, item.physicalStock - item.reservedStock);
}

export async function allocateInventoryToJob(
  db: EcosystemDatabase,
  params: {
    itemId: string;
    job: EngineeringJob;
    quantity: number;
    actorId: string;
  },
): Promise<{ ok: boolean; statusCode: number; error?: string; item?: InventoryItem }> {
  if (params.quantity < 1) {
    return { ok: false, statusCode: 400, error: "Quantity must be at least 1." };
  }

  return withStockLock(params.itemId, async () => {
    db.inventoryItems = db.inventoryItems ?? [];
    db.inventoryMovements = db.inventoryMovements ?? [];

    const item = db.inventoryItems.find((i) => i.id === params.itemId);
    if (!item) {
      return { ok: false, statusCode: 404, error: "Inventory item not found." };
    }

    const available = getAvailableStock(item);
    if (available < params.quantity) {
      return {
        ok: false,
        statusCode: 409,
        error: `Insufficient available stock for ${item.sku}: requested ${params.quantity}, available ${available}.`,
      };
    }

    item.physicalStock -= params.quantity;
    params.job.allocatedParts.push({
      itemId: item.id,
      sku: item.sku,
      partName: `${item.manufacturer} ${item.description}`,
      quantity: params.quantity,
      unitCostPence: item.costPricePence,
      unitSellPricePence: item.sellingPricePence,
    });
    params.job.partsCostPence += item.costPricePence * params.quantity;
    params.job.partsRevenuePence += item.sellingPricePence * params.quantity;

    db.inventoryMovements.push({
      id: `mov-${crypto.randomBytes(3).toString("hex")}`,
      itemId: item.id,
      jobId: params.job.id,
      movementType: "allocate",
      quantity: -params.quantity,
      actorId: params.actorId,
      notes: `Allocated to job ${params.job.jobReference}`,
      createdAt: new Date().toISOString(),
    });

    return { ok: true, statusCode: 200, item };
  });
}

export async function returnInventoryFromJob(
  db: EcosystemDatabase,
  params: {
    itemId: string;
    job: EngineeringJob;
    quantity: number;
    actorId: string;
  },
): Promise<{ ok: boolean; error?: string }> {
  return withStockLock(params.itemId, async () => {
    const item = (db.inventoryItems ?? []).find((i) => i.id === params.itemId);
    if (!item) return { ok: false, error: "Inventory item not found." };

    item.physicalStock += params.quantity;
    db.inventoryMovements = db.inventoryMovements ?? [];
    db.inventoryMovements.push({
      id: `mov-${crypto.randomBytes(3).toString("hex")}`,
      itemId: item.id,
      jobId: params.job.id,
      movementType: "return",
      quantity: params.quantity,
      actorId: params.actorId,
      notes: `Returned unused from job ${params.job.jobReference}`,
      createdAt: new Date().toISOString(),
    });
    return { ok: true };
  });
}

export function createPurchaseRequest(
  db: EcosystemDatabase,
  params: {
    itemId?: string;
    sku: string;
    description: string;
    supplierName: string;
    quantity: number;
    unitCostPence: number;
    requestedBy: string;
  },
): PurchaseRequest {
  db.purchaseRequests = db.purchaseRequests ?? [];
  const pr: PurchaseRequest = {
    id: `pr-${crypto.randomBytes(3).toString("hex")}`,
    ...params,
    status: "pending_approval",
    createdAt: new Date().toISOString(),
  };
  db.purchaseRequests.unshift(pr);
  return pr;
}

export function processGoodsReceived(
  db: EcosystemDatabase,
  params: {
    purchaseRequestId: string;
    actorId: string;
  },
): { ok: boolean; error?: string; pr?: PurchaseRequest } {
  const pr = (db.purchaseRequests ?? []).find((p) => p.id === params.purchaseRequestId);
  if (!pr) return { ok: false, error: "Purchase request not found." };
  if (pr.status !== "approved" && pr.status !== "ordered") {
    return {
      ok: false,
      error: "Purchase request must be approved or ordered before receiving goods.",
    };
  }

  pr.status = "received";
  if (pr.itemId) {
    const item = (db.inventoryItems ?? []).find((i) => i.id === pr.itemId);
    if (item) {
      item.physicalStock += pr.quantity;
      item.orderedStock = Math.max(0, item.orderedStock - pr.quantity);
      db.inventoryMovements = db.inventoryMovements ?? [];
      db.inventoryMovements.push({
        id: `mov-${crypto.randomBytes(3).toString("hex")}`,
        itemId: item.id,
        movementType: "goods_received",
        quantity: pr.quantity,
        actorId: params.actorId,
        notes: `Goods received for PR ${pr.id}`,
        createdAt: new Date().toISOString(),
      });
    }
  }
  return { ok: true, pr };
}
