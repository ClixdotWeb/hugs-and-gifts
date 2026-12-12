/**
 * The live catalogue: the built-in products (src/data/products.ts) merged with the dashboard's
 * database rows. A published row replaces the built-in product with the same slug or adds a new
 * one; a hidden or draft row takes it off the site. Cached, and refreshed the moment the
 * dashboard saves (tag "catalog").
 */
import { cacheLife, cacheTag } from "next/cache";
import { products as builtIn, productsInCategory as inCategory } from "@/data/products";
import type { Product } from "@/data/types";
import { listRows } from "@/lib/admin/db";

export const CATALOG_TAG = "catalog";

export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  let rows: Awaited<ReturnType<typeof listRows>> = [];
  try {
    rows = await listRows();
  } catch {
    // the database is unreachable: keep selling the built-in catalogue
    rows = [];
  }
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const merged: Product[] = [];
  for (const p of builtIn) {
    const row = bySlug.get(p.slug);
    if (!row) merged.push(p);
    else if (row.status === "published") merged.push({ ...p, ...row.data, slug: p.slug, id: p.id });
  }
  const builtInSlugs = new Set(builtIn.map((p) => p.slug));
  for (const row of rows) if (!builtInSlugs.has(row.slug) && row.status === "published") merged.push(row.data);
  return merged;
}

export async function getCatalogProduct(slug: string) {
  return (await getCatalog()).find((p) => p.slug === slug);
}

export async function catalogInCategory(slug: string) {
  return inCategory(slug, await getCatalog());
}
