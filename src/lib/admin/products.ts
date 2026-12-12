/** The dashboard's view of the catalogue: every product with where it comes from and its status. */
import { products as builtIn } from "@/data/products";
import type { Product } from "@/data/types";
import { getRow, listRows, type ProductStatus } from "./db";

export interface AdminProduct {
  product: Product;
  status: ProductStatus;
  /** built-in (in the code), edited (built-in with dashboard changes) or new (added in the dashboard) */
  source: "built-in" | "edited" | "new";
  updatedAt?: string;
}

export async function listAdminProducts(): Promise<{ items: AdminProduct[]; error?: string }> {
  let rows: Awaited<ReturnType<typeof listRows>> = [];
  let error: string | undefined;
  try {
    rows = await listRows();
  } catch (e) {
    error = (e as Error).message;
  }
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const items: AdminProduct[] = builtIn.map((p) => {
    const row = bySlug.get(p.slug);
    return row ? { product: { ...p, ...row.data, slug: p.slug, id: p.id }, status: row.status, source: "edited", updatedAt: row.updated_at } : { product: p, status: "published", source: "built-in" };
  });
  const builtInSlugs = new Set(builtIn.map((p) => p.slug));
  for (const r of rows) if (!builtInSlugs.has(r.slug)) items.unshift({ product: r.data, status: r.status, source: "new", updatedAt: r.updated_at });
  return { items, error };
}

export async function getAdminProduct(slug: string): Promise<AdminProduct | undefined> {
  const base = builtIn.find((p) => p.slug === slug);
  let row;
  try {
    row = await getRow(slug);
  } catch {
    row = undefined;
  }
  if (base) return row ? { product: { ...base, ...row.data, slug, id: base.id }, status: row.status, source: "edited", updatedAt: row.updated_at } : { product: base, status: "published", source: "built-in" };
  return row ? { product: row.data, status: row.status, source: "new", updatedAt: row.updated_at } : undefined;
}

export const isBuiltIn = (slug: string) => builtIn.some((p) => p.slug === slug);
