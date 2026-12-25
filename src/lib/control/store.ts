import { promises as fs } from "fs";
import path from "path";
import { isDemoMode } from "@/lib/runtime-mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";

/**
 * Storage for everything behind /admin. Hosted sites use the control_records table in Supabase;
 * local demo builds use a file. If neither is there it throws, so nothing is ever silently lost.
 */
export type Collection = "staff" | "jobs" | "settings" | "events" | "reviews" | "passports" | "chats" | "audit" | "clients" | "photos" | "stock" | "vanchecks" | "tags" | "faults" | "offers" | "optouts" | "gifts" | "holds"
  | "tasks" | "leads" | "quotes" | "invoices" | "costs" | "suppliers" | "orders" | "renewals" | "crm";

export interface Row<T> {
  id: string;
  data: T;
  version: number;
  createdAt: string;
}

export class ControlUnavailableError extends Error {}
export class AlreadyExistsError extends Error {}

const FILE = path.join(process.cwd(), "data", "runtime", "control.json");
type FileRow = Row<unknown> & { collection: Collection };

// Next bundles pages and routes separately, so the queue lives on globalThis to be shared by both.
const shared = globalThis as unknown as { __avorriaControlQueue?: Promise<unknown> };

async function readFile(): Promise<FileRow[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return [];
  }
}

function withFile<R>(work: (rows: FileRow[]) => { rows?: FileRow[]; result: R }): Promise<R> {
  const run = (shared.__avorriaControlQueue ?? Promise.resolve()).then(async () => {
    const { rows, result } = work(await readFile());
    if (rows) {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      const temp = `${FILE}.tmp`;
      await fs.writeFile(temp, JSON.stringify(rows, null, 1), "utf8");
      await fs.rename(temp, FILE);
    }
    return result;
  });
  shared.__avorriaControlQueue = run.catch(() => undefined);
  return run;
}

function table() {
  if (!isSupabaseAdminConfigured()) throw new ControlUnavailableError("The database isn't connected.");
  return createSupabaseAdminClient().from("control_records");
}

function fail(error: { code?: string; message: string }): never {
  console.error("Control store error", { code: error.code });
  throw new ControlUnavailableError(error.message);
}

const strip = <T>({ id, data, version, createdAt }: FileRow) => ({ id, data: data as T, version, createdAt });

export async function listRows<T>(collection: Collection, limit = 1000): Promise<Row<T>[]> {
  if (isDemoMode()) {
    const rows = (await readFile()).filter((r) => r.collection === collection);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit).map((r) => strip<T>(r));
  }
  const { data, error } = await table()
    .select("id, data, version, created_at")
    .eq("collection", collection)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail(error);
  return data.map((r) => ({ id: r.id, data: r.data as T, version: r.version, createdAt: r.created_at }));
}

const PAGE = 1000;

/** Every record, however many. For anything that adds up money, where a missing row would be a wrong total. */
export async function listAll<T>(collection: Collection): Promise<Row<T>[]> {
  if (isDemoMode()) return listRows<T>(collection, Infinity);
  const all: Row<T>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await table()
      .select("id, data, version, created_at")
      .eq("collection", collection)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) fail(error);
    all.push(...data.map((r) => ({ id: r.id, data: r.data as T, version: r.version, createdAt: r.created_at })));
    if (data.length < PAGE) return all;
  }
}

/** Records where one field inside `data` has this value, such as every visit for one customer. */
export async function listRowsBy<T>(collection: Collection, path: string[], value: string): Promise<Row<T>[]> {
  if (isDemoMode()) {
    const at = (data: unknown) => path.reduce<unknown>((v, key) => (v as Record<string, unknown> | undefined)?.[key], data);
    return (await listRows<T>(collection, Infinity)).filter((r) => at(r.data) === value);
  }
  const column = `data->${path.map((key, i) => (i === path.length - 1 ? `>${key}` : key)).join("->")}`;
  const { data, error } = await table()
    .select("id, data, version, created_at")
    .eq("collection", collection)
    .eq(column, value)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) fail(error);
  return data.map((r) => ({ id: r.id, data: r.data as T, version: r.version, createdAt: r.created_at }));
}

export async function getRow<T>(collection: Collection, id: string): Promise<Row<T> | null> {
  if (isDemoMode()) {
    const row = (await readFile()).find((r) => r.collection === collection && r.id === id);
    return row ? strip<T>(row) : null;
  }
  const { data, error } = await table()
    .select("id, data, version, created_at")
    .eq("collection", collection)
    .eq("id", id)
    .maybeSingle();
  if (error) fail(error);
  return data ? { id: data.id, data: data.data as T, version: data.version, createdAt: data.created_at } : null;
}

/** Adds a new record. Throws AlreadyExistsError if the id is taken. */
export async function insertRow<T>(collection: Collection, id: string, value: T): Promise<void> {
  if (isDemoMode()) {
    return withFile((rows) => {
      if (rows.some((r) => r.collection === collection && r.id === id)) throw new AlreadyExistsError(id);
      const row: FileRow = { collection, id, data: value, version: 1, createdAt: new Date().toISOString() };
      return { rows: [...rows, row], result: undefined };
    });
  }
  const { error } = await table().insert({ collection, id, data: value });
  if (error?.code === "23505") throw new AlreadyExistsError(id);
  if (error) fail(error);
}

/**
 * Reads, changes and saves one record. If someone else saved in between, it reads again and reapplies
 * the change, so two people working on one job never wipe out each other's edits.
 */
export async function updateRow<T>(collection: Collection, id: string, change: (value: T) => T): Promise<T | null> {
  if (isDemoMode()) {
    return withFile((rows) => {
      const row = rows.find((r) => r.collection === collection && r.id === id);
      if (!row) return { result: null };
      row.data = change(row.data as T);
      row.version += 1;
      return { rows, result: row.data as T };
    });
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await getRow<T>(collection, id);
    if (!row) return null;
    const next = change(row.data);
    const { data, error } = await table()
      .update({ data: next, version: row.version + 1, updated_at: new Date().toISOString() })
      .eq("collection", collection)
      .eq("id", id)
      .eq("version", row.version)
      .select("id");
    if (error) fail(error);
    if (data.length) return next;
  }
  throw new ControlUnavailableError("That record is busy. Try again.");
}

/** Saves a record whether or not it exists yet. */
export async function putRow<T>(collection: Collection, id: string, value: T): Promise<void> {
  if ((await updateRow<T>(collection, id, () => value)) !== null) return;
  try {
    await insertRow(collection, id, value);
  } catch (error) {
    if (!(error instanceof AlreadyExistsError)) throw error;
    await updateRow<T>(collection, id, () => value);
  }
}

export async function deleteRow(collection: Collection, id: string): Promise<void> {
  if (isDemoMode()) {
    return withFile((rows) => ({ rows: rows.filter((r) => !(r.collection === collection && r.id === id)), result: undefined }));
  }
  const { error } = await table().delete().eq("collection", collection).eq("id", id);
  if (error) fail(error);
}

/** For anything we promise not to keep, such as old chats. */
export async function deleteOlderThan(collection: Collection, isoDate: string): Promise<void> {
  if (isDemoMode()) {
    return withFile((rows) => ({ rows: rows.filter((r) => r.collection !== collection || r.createdAt >= isoDate), result: undefined }));
  }
  const { error } = await table().delete().eq("collection", collection).lt("created_at", isoDate);
  if (error) fail(error);
}
