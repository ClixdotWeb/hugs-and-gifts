-- Hugs & Gifts — dashboard catalogue (run once in Supabase: SQL Editor → New query → Run)
--
-- Products added in the dashboard, and changes to the built-in ones, are stored here.
-- The website merges this table with the products in src/data/products.ts.
-- Only the server can read or write it (it uses the service-role key); the table is closed to
-- browsers by row-level security with no public policies.

create table if not exists public.catalog_products (
  slug        text primary key,
  data        jsonb       not null,            -- the full product, as in src/data/types.ts
  status      text        not null default 'published' check (status in ('published', 'draft', 'hidden')),
  built_in    boolean     not null default false, -- true when this row changes a built-in product
  updated_at  timestamptz not null default now()
);

alter table public.catalog_products enable row level security;

create index if not exists catalog_products_status_idx on public.catalog_products (status);
