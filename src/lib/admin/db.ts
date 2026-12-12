/**
 * The dashboard's catalogue table in Supabase (supabase/schema.sql), over its REST API.
 * Server only: it uses the service-role key, which must never reach the browser.
 * Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
import type { Product } from "@/data/types";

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

export const dbConfigured = () => !!url() && !!key();

async function rest(path: string, init: RequestInit = {}) {
  if (!dbConfigured()) throw new Error("The database isn't connected yet (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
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
  if (!dbConfigured()) return [];
  const res = await rest("catalog_products?select=*&order=updated_at.desc");
  return res.json();
}

export async function getRow(slug: string): Promise<CatalogRow | undefined> {
  if (!dbConfigured()) return undefined;
  const res = await rest(`catalog_products?select=*&slug=eq.${encodeURIComponent(slug)}`);
  return ((await res.json()) as CatalogRow[])[0];
}

export async function upsertRow(row: Omit<CatalogRow, "updated_at">) {
  await rest("catalog_products?on_conflict=slug", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ ...row, updated_at: new Date().toISOString() }]),
  });
}

export async function deleteRow(slug: string) {
  await rest(`catalog_products?slug=eq.${encodeURIComponent(slug)}`, { method: "DELETE" });
}
