import { SearchBox } from "@/components/layout/SearchBox";
import { categories } from "@/data/categories";
import { productsInCategory } from "@/data/products";
import { getCatalog } from "@/lib/catalog";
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
      {/* live suggestions from the first letter (same search as the header) */}
      <SearchBox variant="band" className="mx-auto mt-4 max-w-3xl sm:mt-5" />
    </section>
  );
}

/** every real category as a tab with its first six products (see RangeTabs) */
export async function CategoryShowcase() {
  const catalog = await getCatalog();
  const tabs = categories
    .filter((c) => c.kind === "category")
    .map((c) => ({ slug: c.slug, name: c.name, blurb: c.blurb, products: productsInCategory(c.slug, catalog).slice(0, 6) }))
    .filter((t) => t.products.length);
  return <RangeTabs tabs={tabs} />;
}
