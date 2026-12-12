import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollageTryOn } from "@/components/listing/CollageTryOn";
import { CategoryBrowser } from "@/components/listing/CategoryBrowser";
import { TypeTiles, curatedGroups, groupByType } from "@/components/listing/TypeTiles";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductCard } from "@/components/ui/ProductCard";
import { PromiseStrip } from "@/components/ui/PromiseStrip";
import { brand } from "@/config/brand";
import { categories, getCategory } from "@/data/categories";
import { productsInCategory } from "@/data/products";
import { getCatalog } from "@/lib/catalog";

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCategory(slug);
  if (!c) return {};
  const description = `${c.blurb} Shop personalised ${c.name.toLowerCase()} from ${brand.name} — design online, premium printing, fast delivery across India.`;
  return {
    title: `Personalised ${c.name}`,
    description,
    alternates: { canonical: `/category/${c.slug}` },
    openGraph: { title: `${c.name} | ${brand.name}`, description, images: [`/placeholders/category-${c.slug}.webp`] },
  };
}

export default function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}

function ListingSkeleton() {
  return (
    <div className="container-x animate-pulse pb-8 pt-4" aria-busy="true" aria-label="Loading products">
      <div className="h-4 w-40 rounded bg-surface" />
      <div className="mt-4 h-[330px] rounded-[2rem] bg-surface sm:h-[370px] md:h-[260px]" />
      <div className="mt-6 grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-[3/4] rounded-2xl bg-surface" />
        ))}
      </div>
    </div>
  );
}

async function CategoryContent({ params }: Pick<PageProps<"/category/[slug]">, "params">) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  const catalog = await getCatalog();
  const items = productsInCategory(slug, catalog);
  const groups = curatedGroups(category.slug, catalog) ?? groupByType(category.slug, items);

  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: category.name,
    itemListElement: items.slice(0, 20).map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${brand.siteUrl}/product/${p.slug}`,
      name: p.name,
    })),
  };

  return (
    <div className="pb-8">
      {/* Category banner — same layout for every category: text on the left, the category photo on the right */}
      <header className="container-x mb-6 sm:mb-8">
        <Breadcrumbs items={[{ name: category.name }]} />
        <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-brand-50 sm:rounded-[2rem] via-white to-brand-100 ring-1 ring-brand-200 md:min-h-[280px]">
          {/* photo: on top on phones, behind the right side from md; a soft mask melts its edge into the panel (no seam) */}
          <div className="relative h-36 [mask-image:linear-gradient(to_bottom,black_25%,rgba(0,0,0,0.6)_60%,transparent)] sm:h-56 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[70%] md:[mask-image:linear-gradient(to_right,transparent,rgba(0,0,0,0.15)_15%,rgba(0,0,0,0.45)_35%,rgba(0,0,0,0.8)_55%,black_75%)]">
            <Image
              src={`/placeholders/category-${category.slug}.webp`}
              alt=""
              fill
              preload
              sizes="(min-width: 768px) 45vw, 100vw"
              className="object-cover"
            />
          </div>

          <div className="relative z-10 flex flex-col justify-center px-4 pb-5 pt-1 sm:px-8 sm:pb-8 md:min-h-[280px] md:max-w-[58%] md:py-10 md:pl-10 lg:pl-12">
            <p className="eyebrow">{category.kind === "collection" ? "Collection" : "Category"}</p>
            <h1 className="mt-2 font-heading text-[26px] font-bold leading-[1.1] sm:text-[36px] lg:text-[46px]">{category.name}</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:mt-3 sm:text-[15px]">
              {category.blurb}{" "}
              <span className="whitespace-nowrap font-semibold text-brand-900">
                <span className="tabular-nums">{category.slug === "new-in" ? groups.length : items.length}</span> {category.slug === "new-in" ? "new categories to explore." : "designs to personalise."}
              </span>
            </p>
            {/* quick filters: padded so the chip outlines are never clipped */}
            <ul className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mt-5 sm:-mx-1 sm:flex-wrap sm:overflow-visible sm:px-1" aria-label="Quick filters">
              {(category.slug === "new-in" ? [] : category.subcategories).map((s) => (
                <li key={s.slug} className="shrink-0">
                  <Link
                    href={`/category/${category.slug}?sub=${s.slug}`}
                    className="flex h-9 items-center rounded-full bg-white/90 px-4 text-sm font-semibold text-brand-900 ring-1 ring-brand-200 backdrop-blur transition-colors hover:bg-white hover:text-brand hover:ring-brand-300"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>
      <div className="container-x">
      {/* Filters read the URL (?sub=, ?price=…) so they render inside Suspense; the fallback is a plain static grid. */}
      {/* the product-type tiles first; choosing one (or any filter) shows every product under it */}
      <Suspense
        fallback={
          groups.length > 1 ? (
            <TypeTiles groups={groups} title={category.name} />
          ) : (
            <div className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-4">
              <h2 className="sr-only">Products</h2>
              {items.slice(0, 12).map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 2} />
              ))}
            </div>
          )
        }
      >
        <CategoryBrowser
          category={category}
          products={items}
          groups={groups}
          // collage frames live here: let shoppers try a collage on a wall (tiles view and the collage list only)
          tryOn={category.slug === "wall-photo-frames" ? <CollageTryOn /> : null}
        />
      </Suspense>
      </div>
      <PromiseStrip />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listLd) }} />
    </div>
  );
}
