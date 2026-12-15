/**
 * Every kind of product the shop already sells, worked out from the built-in products: where it
 * lives (category › sub-category) and a real product of that kind to copy settings from. Picking a
 * kind in the dashboard fills in the category, the photo layout, the print sizes and the 3D model
 * to match, so a new mug is set up like the mugs already in the shop.
 */
import { categories } from "./categories";
import { MODEL_CHOICES, profileFor } from "./product-profiles";
import { products } from "./products";
import type { Product } from "./types";

export interface TypeInfo {
  type: string;
  category: string;
  subcategory: string;
  /** "Home Decoratives › Mugs" */
  where: string;
  /** a real product of this kind to copy settings from */
  template: Product;
}

function build(): TypeInfo[] {
  const byType = new Map<string, Product[]>();
  for (const p of products) byType.set(p.type, [...(byType.get(p.type) ?? []), p]);
  const out: TypeInfo[] = [];
  for (const [type, list] of byType) {
    // the category / sub-category most products of this kind sit in
    const count = new Map<string, number>();
    for (const p of list) count.set(`${p.category}|${p.subcategory}`, (count.get(`${p.category}|${p.subcategory}`) ?? 0) + 1);
    // most products wins; a tie goes to where the best-known product (most reviews) sits
    const best = (k: string) => Math.max(...list.filter((p) => `${p.category}|${p.subcategory}` === k).map((p) => p.reviewCount));
    const [key] = [...count.entries()].sort((a, b) => b[1] - a[1] || best(b[0]) - best(a[0]))[0];
    const [category, subcategory] = key.split("|");
    const cat = categories.find((c) => c.slug === category);
    const sub = cat?.subcategories.find((s) => s.slug === subcategory);
    // the one to copy: a product with the standard build of its 3D model (a plain mug, not the
    // rounded or magic one), then the best-known (most reviews)
    const standard = (p: Product) => {
      const pr = profileFor(p);
      const first = MODEL_CHOICES.find((m) => m.id === pr.model3d);
      return !first?.look || !pr.look || first.look === pr.look ? 1 : 0;
    };
    const template = list.filter((p) => p.category === category && p.subcategory === subcategory).sort((a, b) => standard(b) - standard(a) || b.reviewCount - a.reviewCount)[0] ?? list[0];
    out.push({ type, category, subcategory, where: [cat?.name, sub?.name].filter(Boolean).join(" › "), template });
  }
  return out.sort((a, b) => a.type.localeCompare(b.type));
}

let cache: TypeInfo[] | null = null;
export const typeCatalog = () => (cache ??= build());
export const typeInfo = (type: string) => typeCatalog().find((t) => t.type.toLowerCase() === type.trim().toLowerCase());
