/**
 * The dashboard's catalogue table in Postgres (catalog_products, see db/schema.sql) — or, until
 * DATABASE_URL is set, the local file store (see store.ts).
 * Server only.
 */
import type { Product } from "@/data/types";
import { iso, sql } from "./pg";
import { dbConnected, deleteRecord, getRecord, listRecords, putRecord } from "./store";

export type ProductStatus = "published" | "draft" | "hidden";

export interface CatalogRow {
  slug: string;
  data: Product;
  status: ProductStatus;
  built_in: boolean;
  updated_at: string;
}

/** saving always works: Postgres when connected, the local file otherwise */
export const dbConfigured = () => true;
export { dbConnected };

const LOCAL = "catalog_products";
type LocalRow = Omit<CatalogRow, "updated_at" | "slug">;
const fromLocal = (r: { id: string; data: LocalRow; updated_at: string }): CatalogRow => ({ slug: r.id, ...r.data, updated_at: r.updated_at });

type DbRow = Omit<CatalogRow, "updated_at"> & { updated_at: unknown };
const fromDb = (r: DbRow): CatalogRow => ({ ...r, updated_at: iso(r.updated_at) });
const COLS = "slug, data, status, built_in, updated_at";

/** every row (all statuses) */
export async function listRows(): Promise<CatalogRow[]> {
  if (!dbConnected()) return (await listRecords<LocalRow>(LOCAL)).map(fromLocal).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return (await sql<DbRow>(`select ${COLS} from catalog_products order by updated_at desc`)).map(fromDb);
}

export async function getRow(slug: string): Promise<CatalogRow | undefined> {
  if (!dbConnected()) {
    const r = await getRecord<LocalRow>(LOCAL, slug);
    return r && fromLocal(r);
  }
  const [row] = await sql<DbRow>(`select ${COLS} from catalog_products where slug = $1`, [slug]);
  return row && fromDb(row);
}

export async function upsertRow(row: Omit<CatalogRow, "updated_at">) {
  if (!dbConnected()) {
    const { slug, ...rest } = row;
    await putRecord<LocalRow>(LOCAL, slug, rest);
    return;
  }
  await sql(
    `insert into catalog_products (slug, data, status, built_in, updated_at) values ($1, $2::jsonb, $3, $4, now())
     on conflict (slug) do update set data = excluded.data, status = excluded.status, built_in = excluded.built_in, updated_at = now()`,
    [row.slug, JSON.stringify(row.data), row.status, row.built_in],
  );
}

export async function deleteRow(slug: string) {
  if (!dbConnected()) return deleteRecord(LOCAL, slug);
  await sql("delete from catalog_products where slug = $1", [slug]);
}
