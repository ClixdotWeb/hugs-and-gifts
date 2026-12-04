import { categories } from "@/data/categories";
import { products } from "@/data/products";
import type { Product } from "@/data/types";

const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const SYNONYMS: Record<string, string[]> = {
  frame: ["frames", "photo frame", "picture frame"],
  mug: ["cup", "coffee mug", "mugs"],
  cover: ["case", "phone case", "mobile cover"],
  tshirt: ["t-shirt", "tee", "t shirt"],
  album: ["photo book", "book"],
  pillow: ["cushion"],
  card: ["visiting card", "business card"],
};

function expand(term: string) {
  const out = [term];
  for (const [k, list] of Object.entries(SYNONYMS)) {
    if (term === k || list.includes(term)) out.push(k, ...list);
  }
  return out;
}

/** Pre-built search text per product (name weighted highest). */
const index = products.map((p) => {
  const cat = categories.find((c) => c.slug === p.category);
  const sub = cat?.subcategories.find((s) => s.slug === p.subcategory);
  return {
    p,
    name: normalise(p.name),
    meta: normalise([p.type, cat?.name, sub?.name, ...p.occasions, ...p.recipients].join(" ")),
    body: normalise([p.shortDescription, p.description, ...p.highlights].join(" ")),
  };
});

export function searchProducts(query: string, limit = 60): Product[] {
  const q = normalise(query);
  if (!q) return [];
  const terms = q.split(" ").filter((t) => t.length > 1 || /\d/.test(t));
  if (!terms.length) return [];
  const scored = index
    .map((row) => {
      let score = 0;
      for (const t of terms) {
        const variants = expand(t);
        let best = 0;
        for (const v of variants) {
          if (row.name.includes(v)) best = Math.max(best, row.name.startsWith(v) ? 12 : 9);
          else if (row.meta.includes(v)) best = Math.max(best, 5);
          else if (row.body.includes(v)) best = Math.max(best, 2);
          else if (v.length > 3 && row.name.split(" ").some((w) => w.startsWith(v.slice(0, -1)))) best = Math.max(best, 4);
        }
        if (best === 0) return { row, score: 0 };
        score += best;
      }
      return { row, score: score + row.p.rating };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((r) => r.row.p);
}

export function searchCategories(query: string) {
  const q = normalise(query);
  if (!q) return [];
  return categories.filter((c) => normalise(c.name).includes(q) || c.subcategories.some((s) => normalise(s.name).includes(q)));
}
