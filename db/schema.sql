-- Hugs & Gifts — dashboard tables. The site creates these automatically on first use
-- (src/lib/admin/pg.ts); this file is for reference or for running by hand with psql.
--
-- Products added in the dashboard, and changes to the built-in ones, are stored here.
-- The website merges this table with the products in src/data/products.ts.

create table if not exists catalog_products (
  slug        text primary key,
  data        jsonb       not null,            -- the full product, as in src/data/types.ts
  status      text        not null default 'published' check (status in ('published', 'draft', 'hidden')),
  built_in    boolean     not null default false, -- true when this row changes a built-in product
  updated_at  timestamptz not null default now()
);

create index if not exists catalog_products_status_idx on catalog_products (status);

-- The rest of the dashboard: orders, coupons, reviews, settings and so on, one row per record.
-- (Without DATABASE_URL the site keeps these in .data/store.json on your computer.)
create table if not exists admin_records (
  collection  text        not null,            -- e.g. 'orders', 'coupons', 'settings'
  id          text        not null,
  data        jsonb       not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (collection, id)
);

create index if not exists admin_records_collection_idx on admin_records (collection, created_at desc);
