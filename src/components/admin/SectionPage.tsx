/** A dashboard page made of one list-and-form section (coupons, templates…). Server component. */
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { RecordManager, type RecordRow } from "@/components/admin/RecordManager";
import { Loading } from "@/components/admin/ui";
import { SECTIONS, type SectionKey } from "@/lib/admin/sections";
import { listRecords, type StoredRecord } from "@/lib/admin/store";
import { listAdminProducts } from "@/lib/admin/products";

type Meta = RecordRow["meta"];

export function SectionPage({
  section,
  title,
  subtitle,
  meta,
  withProducts,
  before,
  addLabel,
}: {
  section: SectionKey;
  title: string;
  subtitle: string;
  /** works out extra columns per row */
  meta?: (rows: StoredRecord<Record<string, unknown>>[]) => Promise<(r: StoredRecord<Record<string, unknown>>) => Meta> | ((r: StoredRecord<Record<string, unknown>>) => Meta);
  withProducts?: boolean;
  /** something to show above the list (rendered on the server) */
  before?: React.ReactNode;
  addLabel?: string;
}) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      {before}
      <Suspense fallback={<Loading />}>
        <SectionList section={section} meta={meta} withProducts={withProducts} addLabel={addLabel} />
      </Suspense>
    </>
  );
}

async function SectionList({ section, meta, withProducts, addLabel }: { section: SectionKey; meta?: Parameters<typeof SectionPage>[0]["meta"]; withProducts?: boolean; addLabel?: string }) {
  await connection();
  let rows: StoredRecord<Record<string, unknown>>[] = [];
  let error: string | undefined;
  try {
    rows = await listRecords<Record<string, unknown>>(SECTIONS[section].collection);
  } catch (e) {
    error = (e as Error).message;
  }
  const metaOf = meta ? await meta(rows) : undefined;
  const products = withProducts ? (await listAdminProducts()).items.map((i) => ({ slug: i.product.slug, name: i.product.name })).sort((a, b) => a.name.localeCompare(b.name)) : undefined;
  return (
    <>
      {error && <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <RecordManager section={section} rows={rows.map((r) => ({ ...r, meta: metaOf?.(r) }))} products={products} addLabel={addLabel} />
    </>
  );
}
