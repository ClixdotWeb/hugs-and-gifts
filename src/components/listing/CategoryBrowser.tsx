"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import type { Category, Product } from "@/data/types";
import { ProductDetailRows } from "@/components/product/ProductDetailRows";
import { detailsFor } from "@/data/product-details";
import { ListingView } from "./ListingView";
import { TypeTiles, type TypeGroup } from "./TypeTiles";

/**
 * Category page body: the product-type tiles first; once a type (or any filter) is chosen,
 * every product under it with the usual filters and sorting.
 */
export function CategoryBrowser({ category, products, groups, tryOn }: { category: Category; products: Product[]; groups: TypeGroup[]; tryOn?: React.ReactNode }) {
  const sp = useSearchParams();
  const browsing = ["sub", "type", "price", "size", "shape", "sort", "view"].some((k) => sp.has(k));

  if (!browsing && groups.length > 1) {
    return (
      <div className="space-y-6">
        <TypeTiles groups={groups} title={category.name} />
        {category.slug !== "new-in" && (
        <div className="flex justify-center">
          <Link href={`/category/${category.slug}?view=all`} className="btn-outline px-5 py-3">
            <LayoutGrid className="size-4" aria-hidden="true" /> View all {products.length} products
          </Link>
        </div>
        )}
        {tryOn}
      </div>
    );
  }

  const type = sp.get("type");
  // the best-reviewed product of the chosen type speaks for the details section
  const lead = type ? [...products].filter((p) => p.type === type).sort((a, b) => b.reviewCount - a.reviewCount)[0] : undefined;
  return (
    <div>
      {groups.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Link href={`/category/${category.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" /> All {category.name.toLowerCase()}
          </Link>
          {type && <h2 className="font-heading text-xl font-bold text-brand-900 sm:text-2xl">{groups.find((g) => g.type === type)?.label ?? type}</h2>}
        </div>
      )}
      {type === "Collage Frame" && tryOn}
      <ListingView category={category} products={products} />
      {/* a type's page explains the product below its list, as the reference store does */}
      {lead && <ProductDetailRows rows={detailsFor(lead)} images={lead.images} name={lead.name} />}
    </div>
  );
}
