import Link from "next/link";
import { Suspense } from "react";
import { PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProductsTable, type ProductRowData } from "@/components/admin/ProductsTable";
import { getCategory, realCategories } from "@/data/categories";
import { fromPrice } from "@/data/products";
import { dbConfigured } from "@/lib/admin/db";
import { listAdminProducts } from "@/lib/admin/products";
import { threeDOf } from "@/lib/admin/three-d";

export const metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Everything in your shop. Click a product to change it."
        actions={
          <Link href="/admin/products/new" className="btn-primary px-5 py-2.5">
            <PlusCircle className="size-4" aria-hidden="true" /> Add product
          </Link>
        }
      />
      <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-3xl bg-white" />}>
        <Products />
      </Suspense>
    </>
  );
}

async function Products() {
  const { items, error } = await listAdminProducts();
  const rows: ProductRowData[] = items.map(({ product: p, status, source, updatedAt }) => {
    const td = threeDOf(p);
    return {
      slug: p.slug,
      name: p.name,
      category: p.category,
      categoryName: getCategory(p.category)?.name ?? p.category,
      type: p.type,
      image: p.images[0],
      price: fromPrice(p),
      status,
      source,
      threeD: td.on,
      threeDLabel: td.label,
      nameOnly: p.personalisation.photoSlots.length === 0,
      updatedAt,
    };
  });
  return <ProductsTable rows={rows} categories={realCategories.map((c) => ({ slug: c.slug, name: c.name }))} canSave={dbConfigured() && !error} />;
}
