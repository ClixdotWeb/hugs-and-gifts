import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductFinder } from "@/components/finder/finders";
import { FinderBanner } from "@/components/finder/FinderBanner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { products } from "@/data/products";

export const metadata: Metadata = {
  title: "Product Finder",
  description: "Answer three quick questions — occasion, product type and budget — and we'll suggest the right personalised product.",
  alternates: { canonical: "/product-finder" },
};

export default function ProductFinderPage() {
  return (
    <div className="container-x pb-10">
      <Breadcrumbs items={[{ name: "Product Finder" }]} />
      <FinderBanner
        eyebrow="Find your fit"
        title="Product Finder"
        blurb="Not sure where to start? We'll narrow it down for you."
        image="/placeholders/category-popular-products.webp"
        note="3 quick questions · Under a minute"
        className="mb-6 sm:mb-8"
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <ProductFinder products={products} />
      </Suspense>
    </div>
  );
}
