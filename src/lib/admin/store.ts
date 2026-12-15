/**
 * The shop's records (orders, coupons, reviews, settings…): one small document store.
 * - With SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set, rows live in the `admin_records` table
 *   (supabase/schema.sql).
 * - Without them, everything is kept in a local file, .data/store.json, so the dashboard works on
 *   your computer straight away. That file is not for production: most hosts (Vercel, Netlify)
 *   can't write to disk, so connect Supabase before going live.
 * Server only: the Supabase key must never reach the browser.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

export interface StoredRecord<T> {
  id: string;
  data: T;
  created_at: string;
  updated_at: string;
}

const sbUrl = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
const sbKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const supabaseConfigured = () => !!sbUrl() && !!sbKey();
export const storageMode = (): "supabase" | "file" => (supabaseConfigured() ? "supabase" : "file");

/* ───────────── Supabase ───────────── */

async function rest(pathAndQuery: string, init: RequestInit = {}) {
  const res = await fetch(`${sbUrl()}/rest/v1/${pathAndQuery}`, {
    ...init,
    cache: "no-store",
    headers: { apikey: sbKey()!, Authorization: `Bearer ${sbKey()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.text();
    let msg = body;
    try {
      msg = JSON.parse(body).message ?? body;
    } catch {}
    if (res.status === 404 || /relation .* does not exist|Could not find the table/i.test(msg)) {
      throw new Error("A database table is missing. Run supabase/schema.sql in your Supabase SQL editor.");
    }
    throw new Error(`Database error: ${msg}`);
  }
  return res;
}

const q = encodeURIComponent;

/* ───────────── local file ───────────── */

const FILE = path.join(process.cwd(), ".data", "store.json");
type FileShape = Record<string, Record<string, StoredRecord<unknown>>>;
// one write at a time, so two saves never overwrite each other
let chain: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileShape> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as FileShape;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new Error(`Couldn't read .data/store.json: ${(e as Error).message}`);
  }
}

function mutateFile<R>(fn: (all: FileShape) => R): Promise<R> {
  const run = chain.then(async () => {
    const all = await readFile();
    const result = fn(all);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(all, null, 1));
    await fs.rename(tmp, FILE);
    return result;
  });
  chain = run.catch(() => {});
  return run.catch((e: Error) => {
    throw new Error(/EROFS|EACCES|EPERM/.test(String((e as NodeJS.ErrnoException).code)) ? "This server can't save files. Connect Supabase (see Overview) to save." : e.message);
  });
}

/* ───────────── the API ───────────── */

/** every record in a collection, newest first */
export async function listRecords<T>(collection: string): Promise<StoredRecord<T>[]> {
  if (supabaseConfigured()) {
    const res = await rest(`admin_records?select=id,data,created_at,updated_at&collection=eq.${q(collection)}&order=created_at.desc`);
    return res.json();
  }
  const all = await readFile();
  return Object.values((all[collection] ?? {}) as Record<string, StoredRecord<T>>).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getRecord<T>(collection: string, id: string): Promise<StoredRecord<T> | undefined> {
  if (supabaseConfigured()) {
    const res = await rest(`admin_records?select=id,data,created_at,updated_at&collection=eq.${q(collection)}&id=eq.${q(id)}`);
    return ((await res.json()) as StoredRecord<T>[])[0];
  }
  return (await readFile())[collection]?.[id] as StoredRecord<T> | undefined;
}

/** creates or replaces a record (its created time is kept) */
export async function putRecord<T>(collection: string, id: string, data: T, createdAt?: string): Promise<StoredRecord<T>> {
  const now = new Date().toISOString();
  if (supabaseConfigured()) {
    const existing = createdAt ? undefined : await getRecord<T>(collection, id);
    const row = { collection, id, data, created_at: createdAt ?? existing?.created_at ?? now, updated_at: now };
    await rest("admin_records?on_conflict=collection,id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([row]),
    });
    return { id, data, created_at: row.created_at, updated_at: now };
  }
  return mutateFile((all) => {
    const col = (all[collection] ??= {});
    const rec: StoredRecord<T> = { id, data, created_at: createdAt ?? col[id]?.created_at ?? now, updated_at: now };
    col[id] = rec as StoredRecord<unknown>;
    return rec;
  });
}

/** reads a record, changes it and saves it; returns undefined when it doesn't exist */
export async function updateRecord<T>(collection: string, id: string, change: (data: T) => T): Promise<StoredRecord<T> | undefined> {
  const rec = await getRecord<T>(collection, id);
  if (!rec) return undefined;
  return putRecord(collection, id, change(rec.data), rec.created_at);
}

export async function deleteRecord(collection: string, id: string) {
  if (supabaseConfigured()) {
    await rest(`admin_records?collection=eq.${q(collection)}&id=eq.${q(id)}`, { method: "DELETE" });
    return;
  }
  await mutateFile((all) => {
    delete all[collection]?.[id];
  });
}

/** fills a collection with starting records the first time only (so deleting them all sticks) */
export async function seedOnce<T>(collection: string, items: { id: string; data: T }[]) {
  if (await getRecord("_meta", `seeded:${collection}`)) return;
  for (const it of items) if (!(await getRecord(collection, it.id))) await putRecord(collection, it.id, it.data);
  await putRecord("_meta", `seeded:${collection}`, { at: new Date().toISOString() });
}

/** a short random id, e.g. for coupons or proofs */
export function newId(prefix = "") {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return prefix + Array.from(bytes, (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
}
