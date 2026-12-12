import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { CategoryRail } from "@/components/ui/CategoryRail";
import { ProductCard } from "@/components/ui/ProductCard";
import { categories } from "@/data/categories";
import { productsInCategory } from "@/data/products";
import { getCatalog } from "@/lib/catalog";
import { searchCategories, searchProducts } from "@/lib/search";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="pb-8">
      <Suspense fallback={<div className="container-x h-64 animate-pulse rounded-2xl bg-surface" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim() ?? "";
  const catalog = await getCatalog();
  const results = searchProducts(q, 60, catalog);
  const cats = searchCategories(q);

  return (
    <>
      <div className="container-x py-6">
        <h1 className="text-2xl sm:text-[32px] lg:text-4xl">{q ? <>Results for “{q}”</> : "Search"}</h1>
        <p className="mt-1 text-sm text-muted" aria-live="polite">
          {q ? `${results.length} ${results.length === 1 ? "product" : "products"} found` : "Type in the search bar above to find products."}
        </p>
        {cats.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Matching categories">
            {cats.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {results.length > 0 && <h2 className="sr-only">Matching products</h2>}
        {results.length > 0 && (
          <ul className="mt-6 grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {results.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} priority={i < 2} />
              </li>
            ))}
          </ul>
        )}
        {q && results.length === 0 && (
          <div className="mt-6 rounded-3xl border border-dashed border-line p-8 text-center">
            <SearchX className="mx-auto size-10 text-muted" aria-hidden="true" />
            <p className="mt-3 font-bold">No products match “{q}”.</p>
            <p className="mt-1 text-sm text-muted">Check the spelling, try a simpler word like “frame”, “mug” or “cushion”, or browse a category:</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {categories
                .filter((c) => c.kind === "category")
                .map((c) => (
                  <li key={c.slug}>
                    <Link href={`/category/${c.slug}`} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-brand hover:text-brand">
                      {c.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
      {results.length === 0 && (
        <CategoryRail id="search-popular" title="Popular right now" href="/category/popular-products" products={productsInCategory("popular-products", catalog)} />
      )}
    </>
  );
}
