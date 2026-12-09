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
import { products, productsInCategory } from "@/data/products";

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
  const items = productsInCategory(slug);
  const groups = curatedGroups(category.slug, products) ?? groupByType(category.slug, items);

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
      <header className="container-x mb-8">
        <Breadcrumbs items={[{ name: category.name }]} />
        <div className="relative isolate grid overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-50 via-white to-brand-100 ring-1 ring-brand-200 md:grid-cols-[1.2fr_1fr]">
          {/* photo: on top on phones, right side from md; fades into the panel */}
          <div className="relative h-40 sm:h-52 md:order-2 md:h-auto md:min-h-[260px]">
            <Image
              src={`/placeholders/category-${category.slug}.webp`}
              alt=""
              fill
              preload
              sizes="(min-width: 768px) 45vw, 100vw"
              className="object-cover"
            />
            <span
              className="absolute inset-0 bg-gradient-to-t from-brand-50 via-brand-50/10 to-transparent md:bg-gradient-to-r md:from-brand-50 md:via-brand-50/20"
              aria-hidden="true"
            />
          </div>

          <div className="relative flex flex-col justify-center px-5 pb-6 pt-1 sm:px-8 sm:pb-8 md:py-10 md:pl-10 lg:pl-12">
            <p className="eyebrow">{category.kind === "collection" ? "Collection" : "Category"}</p>
            <h1 className="mt-2 font-heading text-[26px] font-bold leading-[1.1] sm:text-[36px] lg:text-[46px]">{category.name}</h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
              {category.blurb}{" "}
              <span className="whitespace-nowrap font-semibold text-brand-900">
                <span className="tabular-nums">{items.length}</span> designs to personalise.
              </span>
            </p>
            {/* quick filters: padded so the chip outlines are never clipped */}
            <ul className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 sm:-mx-1 sm:flex-wrap sm:overflow-visible sm:px-1" aria-label="Quick filters">
              {category.subcategories.map((s) => (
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
