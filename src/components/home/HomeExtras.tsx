import { Search } from "lucide-react";
import { categories } from "@/data/categories";
import { productsInCategory } from "@/data/products";
import { RangeTabs } from "./RangeTabs";

/**
 * Homepage sections that mirror the reference store's layout, in our own style:
 * a search band and a tabbed "Explore our range" section.
 * Both use the shared container, section spacing, headings and card grid so they line up
 * with the rest of the page.
 */

/** "Products, perfectly personalised for you" with a full-width search */
export function SearchBand() {
  return (
    <section aria-labelledby="search-band-heading" className="container-x pt-10 sm:pt-14">
      <h2 id="search-band-heading" className="text-balance text-center font-heading text-xl font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
        Products, perfectly personalised for you
      </h2>
      <form action="/search" role="search" className="mx-auto mt-4 flex max-w-3xl items-center rounded-full bg-brand-50 p-1.5 ring-1 ring-brand-200 focus-within:ring-2 focus-within:ring-brand-300 sm:mt-5">
        <label htmlFor="home-search" className="sr-only">
          Search products
        </label>
        <input
          id="home-search"
          name="q"
          type="search"
          placeholder="Search for photo frames, mugs, name pencils…"
          className="h-11 min-w-0 flex-1 bg-transparent px-4 text-[15px] text-ink placeholder:text-muted/80 focus:outline-none sm:h-12"
        />
        <button type="submit" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white transition-colors hover:bg-brand-700 sm:size-12" aria-label="Search">
          <Search className="size-5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

/** every real category as a tab with its first six products (see RangeTabs) */
export function CategoryShowcase() {
  const tabs = categories
    .filter((c) => c.kind === "category")
    .map((c) => ({ slug: c.slug, name: c.name, blurb: c.blurb, products: productsInCategory(c.slug).slice(0, 6) }))
    .filter((t) => t.products.length);
  return <RangeTabs tabs={tabs} />;
}
