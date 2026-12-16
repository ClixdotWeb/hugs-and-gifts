/**
 * The dashboard's Postgres connection (DATABASE_URL). One pool per server process; the tables in
 * db/schema.sql are created on first use, so a fresh database needs no manual setup.
 * Server only.
 */
import { Pool } from "pg";

export const databaseUrl = () => process.env.DATABASE_URL?.trim() || undefined;

const SCHEMA = `
create table if not exists catalog_products (
  slug        text primary key,
  data        jsonb       not null,
  status      text        not null default 'published' check (status in ('published', 'draft', 'hidden')),
  built_in    boolean     not null default false,
  updated_at  timestamptz not null default now()
);
create index if not exists catalog_products_status_idx on catalog_products (status);
create table if not exists admin_records (
  collection  text        not null,
  id          text        not null,
  data        jsonb       not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists admin_records_collection_idx on admin_records (collection, created_at desc);
`;

type Global = typeof globalThis & { __hgPool?: Pool; __hgSchema?: Promise<void> };
const g = globalThis as Global;

function pool(): Pool {
  if (!g.__hgPool) {
    g.__hgPool = new Pool({ connectionString: databaseUrl(), max: 5, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 });
    g.__hgPool.on("error", () => {}); // an idle client dropped: the pool replaces it
  }
  return g.__hgPool;
}

function ensureSchema(): Promise<void> {
  g.__hgSchema ??= pool()
    .query(SCHEMA)
    .then(() => undefined)
    .catch((e) => {
      g.__hgSchema = undefined; // try again on the next request
      throw e;
    });
  return g.__hgSchema;
}

/** runs a query, creating the tables first if they're missing */
export async function sql<R extends object = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<R[]> {
  try {
    await ensureSchema();
    return (await pool().query(text, params)).rows as R[];
  } catch (e) {
    throw new Error(`Database error: ${(e as Error).message}`);
  }
}

/** timestamps come back as Date; the dashboard works with ISO strings */
export const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));
