import type { Product } from "@/data/types";
import { fromPrice } from "@/data/products";

export const PRICE_BANDS = [
  { id: "u500", label: "Under ₹500", min: 0, max: 499 },
  { id: "500-999", label: "₹500 – ₹999", min: 500, max: 999 },
  { id: "1000-1999", label: "₹1,000 – ₹1,999", min: 1000, max: 1999 },
  { id: "2000p", label: "₹2,000 & above", min: 2000, max: Infinity },
];

export const SIZE_BANDS = [
  { id: "small", label: "Small (up to 6 in)", test: (w: number, h: number) => Math.max(w, h) <= 6 },
  { id: "medium", label: "Medium (7 – 12 in)", test: (w: number, h: number) => Math.max(w, h) > 6 && Math.max(w, h) <= 12 },
  { id: "large", label: "Large (over 12 in)", test: (w: number, h: number) => Math.max(w, h) > 12 },
];

export const SORTS = [
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "new", label: "Newest first" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
];

export interface FilterState {
  sub: string[];
  price: string[];
  type: string[];
  size: string[];
  shape: string[];
  sort: string;
}

export function readFilters(sp: URLSearchParams): FilterState {
  const list = (k: string) => (sp.get(k) ? sp.get(k)!.split(",").filter(Boolean) : []);
  return {
    sub: list("sub"),
    price: list("price"),
    type: list("type"),
    size: list("size"),
    shape: list("shape"),
    sort: sp.get("sort") ?? "popular",
  };
}

/** Virtual subcategories used by collections (Popular, New In). */
const SPECIAL_SUBS: Record<string, (p: Product) => boolean> = {
  "best-sellers": (p) => p.reviewCount >= 500,
  "top-rated": (p) => p.rating >= 4.7,
  "under-499": (p) => fromPrice(p) < 500,
  "this-month": (p) => !!p.newIn,
  trending: (p) => !!p.newIn && p.rating >= 4.5,
};

function matchesSub(p: Product, sub: string) {
  return p.subcategory === sub || (p.occasions as string[]).includes(sub) || (SPECIAL_SUBS[sub]?.(p) ?? false);
}

export function applyFilters(products: Product[], f: FilterState) {
  let out = products.filter((p) => {
    if (f.sub.length && !f.sub.some((s) => matchesSub(p, s))) return false;
    if (f.type.length && !f.type.includes(p.type)) return false;
    if (f.price.length) {
      const price = fromPrice(p);
      if (!PRICE_BANDS.filter((b) => f.price.includes(b.id)).some((b) => price >= b.min && price <= b.max)) return false;
    }
    if (f.size.length) {
      const bands = SIZE_BANDS.filter((b) => f.size.includes(b.id));
      if (!p.sizes.some((s) => bands.some((b) => b.test(s.widthIn, s.heightIn)))) return false;
    }
    if (f.shape.length) {
      const shapes = p.shapes?.map((s) => s.id) ?? ["rectangle"];
      if (!shapes.some((s) => f.shape.includes(s))) return false;
    }
    return true;
  });
  const sorters: Record<string, (a: Product, b: Product) => number> = {
    popular: (a, b) => Number(!!b.popular) - Number(!!a.popular) || b.reviewCount - a.reviewCount,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    new: (a, b) => Number(!!b.newIn) - Number(!!a.newIn) || b.id.localeCompare(a.id),
    "price-asc": (a, b) => fromPrice(a) - fromPrice(b),
    "price-desc": (a, b) => fromPrice(b) - fromPrice(a),
  };
  out = [...out].sort(sorters[f.sort] ?? sorters.popular);
  return out;
}

/** Options available in this set of products, with counts. */
export function facetOptions(products: Product[]) {
  const types = new Map<string, number>();
  const shapes = new Map<string, number>();
  products.forEach((p) => {
    types.set(p.type, (types.get(p.type) ?? 0) + 1);
    (p.shapes?.map((s) => s.id) ?? ["rectangle"]).forEach((s) => shapes.set(s, (shapes.get(s) ?? 0) + 1));
  });
  return {
    types: [...types.entries()].sort((a, b) => b[1] - a[1]),
    shapes: [...shapes.entries()],
  };
}
