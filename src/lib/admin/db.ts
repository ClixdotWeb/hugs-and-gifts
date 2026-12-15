/**
 * The dashboard's catalogue table in Supabase (supabase/schema.sql), over its REST API — or, until
 * Supabase is connected, the local file store (see store.ts).
 * Server only: it uses the service-role key, which must never reach the browser.
 */
import type { Product } from "@/data/types";
import { deleteRecord, getRecord, listRecords, putRecord, supabaseConfigured } from "./store";

export type ProductStatus = "published" | "draft" | "hidden";

export interface CatalogRow {
  slug: string;
  data: Product;
  status: ProductStatus;
  built_in: boolean;
  updated_at: string;
}

const url = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY;

/** saving always works: Supabase when connected, the local file otherwise */
export const dbConfigured = () => true;
export { supabaseConfigured };

const LOCAL = "catalog_products";
type LocalRow = Omit<CatalogRow, "updated_at" | "slug">;
const fromLocal = (r: { id: string; data: LocalRow; updated_at: string }): CatalogRow => ({ slug: r.id, ...r.data, updated_at: r.updated_at });

async function rest(path: string, init: RequestInit = {}) {
  const res = await fetch(`${url()}/rest/v1/${path}`, {
    ...init,
    cache: "no-store",
    headers: { apikey: key()!, Authorization: `Bearer ${key()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.text();
    let msg = body;
    try {
      msg = JSON.parse(body).message ?? body;
    } catch {}
    if (res.status === 404 || /relation .* does not exist|Could not find the table/i.test(msg)) {
      throw new Error("The catalogue table is missing. Run supabase/schema.sql in your Supabase SQL editor.");
    }
    throw new Error(`Database error: ${msg}`);
  }
  return res;
}

/** every row (all statuses) */
export async function listRows(): Promise<CatalogRow[]> {
  if (!supabaseConfigured()) return (await listRecords<LocalRow>(LOCAL)).map(fromLocal).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const res = await rest("catalog_products?select=*&order=updated_at.desc");
  return res.json();
}

export async function getRow(slug: string): Promise<CatalogRow | undefined> {
  if (!supabaseConfigured()) {
    const r = await getRecord<LocalRow>(LOCAL, slug);
    return r && fromLocal(r);
  }
  const res = await rest(`catalog_products?select=*&slug=eq.${encodeURIComponent(slug)}`);
  return ((await res.json()) as CatalogRow[])[0];
}

export async function upsertRow(row: Omit<CatalogRow, "updated_at">) {
  if (!supabaseConfigured()) {
    const { slug, ...rest } = row;
    await putRecord<LocalRow>(LOCAL, slug, rest);
    return;
  }
  await rest("catalog_products?on_conflict=slug", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ ...row, updated_at: new Date().toISOString() }]),
  });
}

export async function deleteRow(slug: string) {
  if (!supabaseConfigured()) return deleteRecord(LOCAL, slug);
  await rest(`catalog_products?slug=eq.${encodeURIComponent(slug)}`, { method: "DELETE" });
}
