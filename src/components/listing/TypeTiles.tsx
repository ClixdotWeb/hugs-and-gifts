import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/types";
import { fromMrp, fromPrice, products as builtIn } from "@/data/products";
import { formatINR } from "@/lib/format";

/**
 * A category opens on its product types, the way the reference store's sections do: one tile per
 * type (photo, name, "From ₹X"). Every tile opens the list of that type, with its product details below.
 */
export interface TypeGroup {
  /** unique per tile */
  key: string;
  type: string;
  label: string;
  href: string;
  image: string;
  price: number;
  /** struck-through price, only for single-product tiles */
  mrp?: number;
  single: boolean;
  count: number;
}

/** types that have their own landing page (with the full guide) instead of a plain list */
const TYPE_PAGES: Record<string, string> = { "wall-decoratives|Canvas Print": "/collections/canvas-photo-frames" };

const PLURAL: Record<string, string> = { Scarf: "Scarves", Stationery: "Stationery", "Desk Organiser": "Desk Organisers", "Collage Frame": "Photo Collage Frames" };
const plural = (t: string) => PLURAL[t] ?? (/s$/i.test(t) ? t : `${t}s`);

const BUILT_IN = new Set(builtIn.map((p) => p.slug));

export function groupByType(categorySlug: string, items: Product[]): TypeGroup[] {
  // a product added in the dashboard gets a tile of its own (shown first), so it's never hidden
  // inside another product's "N designs" tile
  const added: TypeGroup[] = items
    .filter((p) => !BUILT_IN.has(p.slug))
    .map((p) => ({
      key: `added:${p.slug}`,
      type: p.type,
      label: p.name,
      href: `/product/${p.slug}`,
      image: p.images[0],
      price: fromPrice(p),
      mrp: fromMrp(p),
      single: true,
      count: 1,
    }));
  const map = new Map<string, Product[]>();
  for (const p of items) if (BUILT_IN.has(p.slug)) map.set(p.type, [...(map.get(p.type) ?? []), p]);
  const grouped = [...map.entries()].map(([type, list]) => {
    const lead = [...list].sort((a, b) => b.reviewCount - a.reviewCount)[0];
    const single = list.length === 1;
    return {
      type,
      label: single ? lead.name.replace(/\s*\((?:pack|set) of \d+\)\s*$/i, "") : plural(type),
      // every tile opens the list of that type (with its product details), never a lone product page
      href: TYPE_PAGES[`${categorySlug}|${type}`] ?? `/category/${categorySlug}?type=${encodeURIComponent(type)}`,
      image: lead.images[0],
      price: Math.min(...list.map(fromPrice)),
      mrp: single ? fromMrp(lead) : undefined,
      single,
      count: list.length,
      key: type,
    };
  });
  return [...added, ...grouped];
}

export function TypeTiles({ groups, title }: { groups: TypeGroup[]; title: string }) {
  return (
    <section aria-labelledby="type-tiles-heading" className="rounded-2xl bg-brand-50 p-3.5 ring-1 ring-brand-200 sm:rounded-[2rem] sm:p-8 lg:p-10">
      <h2 id="type-tiles-heading" className="section-head text-center font-heading text-lg font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl lg:text-[28px]">
        {title}
      </h2>
      {/* six tiles sit in one row on desktop (two rows of three on tablets); otherwise five across */}
      <ul className={`grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 sm:gap-6 ${groups.length === 6 ? "lg:grid-cols-6" : "lg:grid-cols-5"}`}>
        {groups.map((g, i) => (
          <li key={g.key}>
            <Link href={g.href} className="group flex flex-col items-center text-center">
              <span className="relative block aspect-square w-full overflow-hidden rounded-xl bg-white shadow-soft sm:rounded-2xl">
                <Image src={g.image} alt="" fill sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 260px" priority={i < 5} className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                {!g.single && (
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-brand-900 backdrop-blur">
                    {g.count} designs
                  </span>
                )}
              </span>
              <span className="mt-2 text-sm font-semibold leading-snug text-ink group-hover:text-brand sm:mt-3 sm:text-base">{g.label}</span>
              <span className="mt-0.5 flex items-baseline gap-1.5 text-[13px] tabular-nums sm:text-sm">
                {g.mrp && <span className="text-muted line-through">{formatINR(g.mrp)}</span>}
                <span className="font-semibold text-brand">
                  {g.single ? "" : "From "}
                  {formatINR(g.price)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** New In shows a fixed set of tiles (as the reference store does), each opening that type in its own category */
const NEW_IN_TILES: { category: string; type: string; label: string; href: string; image?: string }[] = [
  { category: "wall-photo-frames", type: "Collage Frame", label: "Photo Collage Frames", href: "/collections/photo-collage-frames", image: "/pictures/collage/acrylic.webp" },
  { category: "desk-decoratives", type: "Calendar", label: "Wall Photo Calendars", href: "/collections/wall-photo-calendars" },
  { category: "home-decoratives", type: "Ornament", label: "Christmas Ornaments", href: "/collections/christmas-ornaments" },
  { category: "desk-decoratives", type: "Photo Lamp", label: "Photo Lamps", href: "/collections/photo-lamps" },
  { category: "wall-photo-frames", type: "Matte Photo Frame", label: "Matte Photo Frames", href: "/collections/matte-photo-frames" },
  { category: "wall-photo-frames", type: "Floating Acrylic Photo Frame", label: "Floating Acrylic Photo Frames", href: "/collections/floating-acrylic-photo-frames" },
];

export function curatedGroups(categorySlug: string, all: Product[]): TypeGroup[] | null {
  if (categorySlug !== "new-in") return null;
  // products added in the dashboard and marked "New in" come first, each with its own tile
  const added = groupByType("new-in", all.filter((p) => p.newIn && !BUILT_IN.has(p.slug)));
  const curated = NEW_IN_TILES.flatMap((t) => {
    const g = groupByType(t.category, all.filter((p) => p.category === t.category && p.type === t.type && BUILT_IN.has(p.slug)))[0];
    // each New In tile opens its own page explaining that category
    return g ? [{ ...g, label: t.label, href: t.href, image: t.image ?? g.image }] : [];
  });
  return [...added, ...curated];
}
