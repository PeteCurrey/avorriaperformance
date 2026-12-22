import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import { appendAuditLog, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  allocateInventoryToJob,
  createPurchaseRequest,
  processGoodsReceived,
  returnInventoryFromJob,
} from "@/lib/operations/inventory";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || (session.role !== "admin" && session.role !== "technician")) {
    return NextResponse.json({ error: "Operations or engineer access required" }, { status: 403 });
  }

  const db = await readEcosystemDb();
  return NextResponse.json({
    items: db.inventoryItems ?? [],
    movements: (db.inventoryMovements ?? []).slice(-25).reverse(),
    purchaseRequests: db.purchaseRequests ?? [],
  });
}

const inventorySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_item"),
    sku: z.string().min(2).max(40),
    manufacturer: z.string().min(2).max(80),
    description: z.string().min(2).max(160),
    category: z.string().min(2).max(60),
    costPricePence: z.number().int().min(0),
    sellingPricePence: z.number().int().min(0),
    physicalStock: z.number().int().min(0),
    reorderThreshold: z.number().int().min(0).default(2),
    storageLocation: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("allocate_to_job"),
    itemId: z.string().min(3),
    jobId: z.string().min(3),
    quantity: z.number().int().min(1),
  }),
  z.object({
    action: z.literal("return_from_job"),
    itemId: z.string().min(3),
    jobId: z.string().min(3),
    quantity: z.number().int().min(1),
  }),
  z.object({
    action: z.literal("purchase_request"),
    itemId: z.string().optional(),
    sku: z.string().min(2),
    description: z.string().min(2),
    supplierName: z.string().min(2),
    quantity: z.number().int().min(1),
    unitCostPence: z.number().int().min(0),
  }),
  z.object({
    action: z.literal("approve_po"),
    purchaseRequestId: z.string().min(3),
  }),
  z.object({
    action: z.literal("goods_received"),
    purchaseRequestId: z.string().min(3),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session || (session.role !== "admin" && session.role !== "technician")) {
    return NextResponse.json({ error: "Operations or engineer access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = inventorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inventory request" }, { status: 400 });
  }

  const db = await readEcosystemDb();
  const payload = parsed.data;

  if (payload.action === "add_item") {
    if (session.role !== "admin") {
      return NextResponse.json({ error: "Admin / Parts Manager required to add SKUs" }, { status: 403 });
    }
    db.inventoryItems = db.inventoryItems ?? [];
    const item = {
      id: `inv-${crypto.randomBytes(3).toString("hex")}`,
      ...payload,
      reservedStock: 0,
      orderedStock: 0,
    };
    db.inventoryItems.push(item);
    await writeEcosystemDb(db);
    return NextResponse.json({ item }, { status: 201 });
  }

  if (payload.action === "allocate_to_job") {
    const job = (db.engineeringJobs ?? []).find((j) => j.id === payload.jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    const res = await allocateInventoryToJob(db, {
      itemId: payload.itemId,
      job,
      quantity: payload.quantity,
      actorId: session.userId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.statusCode });
    await writeEcosystemDb(db);
    return NextResponse.json({ item: res.item, job });
  }

  if (payload.action === "return_from_job") {
    const job = (db.engineeringJobs ?? []).find((j) => j.id === payload.jobId);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    const res = await returnInventoryFromJob(db, {
      itemId: payload.itemId,
      job,
      quantity: payload.quantity,
      actorId: session.userId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 404 });
    await writeEcosystemDb(db);
    return NextResponse.json({ ok: true });
  }

  if (payload.action === "purchase_request") {
    const pr = createPurchaseRequest(db, {
      ...payload,
      requestedBy: session.userId,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ purchaseRequest: pr }, { status: 201 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin / Parts Manager approval required" }, { status: 403 });
  }

  if (payload.action === "approve_po") {
    const pr = (db.purchaseRequests ?? []).find((p) => p.id === payload.purchaseRequestId);
    if (!pr) return NextResponse.json({ error: "Purchase request not found" }, { status: 404 });
    pr.status = "approved";
    pr.approvedBy = session.userId;
    await appendAuditLog(db, {
      actorId: session.userId,
      actorRole: session.role,
      action: "purchase_order_approved",
      entityType: "purchase_request",
      entityId: pr.id,
    });
    await writeEcosystemDb(db);
    return NextResponse.json({ purchaseRequest: pr });
  }

  if (payload.action === "goods_received") {
    const res = processGoodsReceived(db, {
      purchaseRequestId: payload.purchaseRequestId,
      actorId: session.userId,
    });
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    await writeEcosystemDb(db);
    return NextResponse.json({ purchaseRequest: res.pr });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
