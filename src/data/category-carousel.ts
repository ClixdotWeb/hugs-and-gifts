/**
 * Data for the homepage "Shop by Category" carousel.
 * Edit `CAROUSEL_ORDER` (or the categories/products themselves) to change what appears.
 * Each item: { id, name, slug, image, itemCount } — plus a few products shown when a tile is opened.
 */
import { categories } from "./categories";
import { fromMrp, fromPrice, products as builtIn, productsInCategory } from "./products";
import type { Product } from "./types";

export interface CarouselCategory {
  id: string;
  name: string;
  slug: string;
  image: string;
  itemCount: number;
}

export interface CarouselProduct {
  slug: string;
  name: string;
  image: string;
  price: number;
  mrp?: number;
  fromLabel: boolean;
  unit: string;
}

/** Order of tiles in the carousel (any category or collection slug from categories.ts). */
export const CAROUSEL_ORDER = [
  // "popular-products" has its own row on the homepage, so it isn't repeated here
  "wall-photo-frames",
  "home-decoratives",
  "mugs-drinkware",
  "photo-albums-prints",
  "desk-decoratives",
  "gifting",
  "wall-decoratives",
  "fashion-accessories",
  "kids-zone",
  "mobile-accessories",
  "car-accessories",
  "business-needs",
  "new-in",
];

/** `list`: the live catalogue (getCatalog()), so dashboard changes show here too */
export function getCarouselData(productsPerCategory = 8, list: Product[] = builtIn) {
  const categoriesOut: CarouselCategory[] = [];
  const products: Record<string, CarouselProduct[]> = {};
  for (const slug of CAROUSEL_ORDER) {
    const c = categories.find((x) => x.slug === slug);
    if (!c) continue;
    const inCat = productsInCategory(slug, list);
    categoriesOut.push({ id: c.slug, name: c.name, slug: c.slug, image: `/placeholders/category-${c.slug}.webp`, itemCount: inCat.length });
    products[slug] = inCat.slice(0, productsPerCategory).map((p) => ({
      slug: p.slug,
      name: p.name,
      image: p.images[0],
      price: fromPrice(p),
      mrp: fromMrp(p),
      fromLabel: p.sizes.length > 1,
      unit: p.unit,
    }));
  }
  return { categories: categoriesOut, products };
}
