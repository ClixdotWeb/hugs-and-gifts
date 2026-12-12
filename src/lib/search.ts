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
/** everyday words people search with for a kind of product (beyond its name and type) */
const TYPE_WORDS: Record<string, string> = {
  Nameplate: "home house door family name plate",
  Keychain: "key chain key ring",
  Mug: "cup coffee tea",
  Bottle: "water sipper flask",
  "Phone Case": "mobile cover back cover",
  Calendar: "planner",
  Clock: "watch",
  "Exam Board": "clipboard writing board",
  "Name Slips": "name label book label sticker",
};

/** a word and its singular ("plates" → plate, "boxes" → box), for matching plurals */
function forms(v: string) {
  if (v.length <= 3) return [v];
  if (/(ches|shes|xes|sses)$/.test(v)) return [v, v.slice(0, -2)];
  if (/s$/.test(v) && !/ss$/.test(v)) return [v, v.slice(0, -1)];
  return [v];
}

/** one product's search text (name weighted highest) */
function rowFor(p: Product) {
  const cat = categories.find((c) => c.slug === p.category);
  const sub = cat?.subcategories.find((s) => s.slug === p.subcategory);
  return {
    p,
    name: normalise(p.name),
    type: normalise(p.type),
    // the main category, occasions and who it's for count as direct matches ("kids", "birthday")
    direct: normalise([cat?.name, TYPE_WORDS[p.type], ...p.occasions, ...p.recipients].join(" ")),
    meta: normalise([p.type, TYPE_WORDS[p.type], cat?.name, sub?.name, ...p.occasions, ...p.recipients].join(" ")),
    body: normalise([p.shortDescription, p.description, ...p.highlights].join(" ")),
  };
}
type Row = ReturnType<typeof rowFor>;

/** the search index for a product list (the live catalogue includes dashboard products), built once per list */
const indexes = new WeakMap<Product[], Row[]>();
function indexOf(list: Product[]) {
  let rows = indexes.get(list);
  if (!rows) indexes.set(list, (rows = list.map(rowFor)));
  return rows;
}

export function searchProducts(query: string, limit = 60, list: Product[] = products): Product[] {
  return suggest(query, limit, list).products;
}

/** the earlier full-text search, kept for reference */
export function searchProductsLegacy(query: string, limit = 60): Product[] {
  const q = normalise(query);
  if (!q) return [];
  const terms = q.split(" ").filter((t) => t.length > 1 || /\d/.test(t));
  if (!terms.length) return [];
  const scored = indexOf(products)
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

/* ───────────── as-you-type suggestions ───────────── */

const words = (s: string) => s.split(" ").filter(Boolean);

/** one edit apart (a typo): a letter missing, extra, changed or two swapped */
function nearlyEqual(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length || i === b.length) return Math.abs(a.length - b.length) <= 1;
  const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return swapped || a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}

/** how well one typed word matches a product; the last word is still being typed, so it matches word starts */
/**
 * How one typed word matches a product, and how directly: tier 3 = its name or product type,
 * 2 = its category, occasions or recipients, 1 = only its description or a typo.
 */
function termMatch(row: Row, t: string, partial: boolean) {
  const nameWords = words(row.name);
  const typeWords = [...words(row.type), ...words(row.direct)];
  const metaWords = words(row.meta);
  let best = 0;
  let tier = 0;
  const variants = (partial ? [t] : expand(t)).flatMap(forms);
  for (const v of variants) {
    if (row.name.startsWith(v) || nameWords.some((w) => w.startsWith(v)) || typeWords.some((w) => w.startsWith(v))) tier = 3;
    // part of a joined word: "plate" in nameplate, "chain" in keychain
    else if (v.length >= 4 && [...nameWords, ...typeWords].some((w) => w.includes(v))) tier = 3;
    else if ((!partial || v.length > 1) && metaWords.some((w) => w.startsWith(v))) tier = Math.max(tier, 2);
    else if (row.body.includes(v) || (v.length >= 3 && words(row.body).some((w) => w.startsWith(v)))) tier = Math.max(tier, 1);
  }
  for (const v of variants) {
    if (row.name.startsWith(v)) best = Math.max(best, 14);
    else if (nameWords.some((w) => w.startsWith(v))) best = Math.max(best, 10);
    else if (v.length >= 4 && [...nameWords, ...typeWords].some((w) => w.includes(v))) best = Math.max(best, 8);
    // a single letter only matches product names (not every product in "Kids Zone" for "z")
    else if ((!partial || v.length > 1) && metaWords.some((w) => w.startsWith(v))) best = Math.max(best, 6);
    else if (!partial && row.body.includes(v)) best = Math.max(best, 2);
    // a longer word still being typed can also match the description ("dishw" → dishwasher safe)
    else if (partial && v.length >= 3 && words(row.body).some((w) => w.startsWith(v))) best = Math.max(best, 2);
  }
  // synonyms also count while typing ("cu" → cup → mug), once there are two letters
  if (!best && partial && t.length >= 2) {
    for (const [k, list] of Object.entries(SYNONYMS)) {
      if ([k, ...list].some((s) => s.startsWith(t)) && (row.name.includes(k) || row.meta.includes(k))) best = Math.max(best, 5);
    }
  }
  if (best && !tier) tier = 3; // a synonym of the name or type ("cup" → mug)
  // a typo in a longer word
  if (!best && t.length >= 4 && nameWords.some((w) => nearlyEqual(w.slice(0, Math.max(t.length, w.length)), t) || nearlyEqual(w, t))) {
    best = 3;
    tier = 1;
  }
  return { score: best, tier: best ? tier : 0 };
}

export interface SuggestGroup {
  label: string;
  href: string;
  count: number;
  kind: "category" | "type";
}

/**
 * Suggestions while typing, from the very first letter: the best-matching products (names
 * starting with the letters typed rank first) and the categories / product types that match.
 */
export function suggest(query: string, limit = 6, list: Product[] = products): { products: Product[]; groups: SuggestGroup[]; total: number } {
  const plain = suggestFor(query, limit, list);
  const q0 = normalise(query);
  // words typed apart that are one word in product names ("key chain" → keychain, "name slip" → nameslip)
  if (q0.includes(" ")) {
    const joined = suggestFor(q0.replace(/ /g, "") + (/\s$/.test(query) ? " " : ""), limit, list);
    if (joined.total && (joined.tier > plain.tier || (joined.tier === plain.tier && joined.total > plain.total))) return joined;
  }
  return plain;
}

function suggestFor(query: string, limit: number, list: Product[]) {
  const q = normalise(query);
  if (!q) return { products: [] as Product[], groups: [] as SuggestGroup[], total: 0, tier: 0 };
  const terms = words(q);
  const last = terms.length - 1;
  const typedEnd = !/\s$/.test(query); // the last word is still being typed
  const all = indexOf(list)
    .map((row) => {
      let score = 0;
      let weakest = Infinity;
      for (let i = 0; i < terms.length; i++) {
        const m = termMatch(row, terms[i], i === last && typedEnd);
        if (!m.score) return null;
        score += m.score;
        weakest = Math.min(weakest, m.tier);
      }
      // the words in the order typed ("photo f" → "photo frame") beat the same letters scattered about
      const phrase = row.name.includes(q) || words(row.name).some((_, i, ws) => ws.slice(i).join(" ").startsWith(q));
      return { p: row.p, tier: weakest, score: score + (phrase && terms.length > 1 ? 12 : 0) + row.p.rating / 10 + (row.p.popular ? 0.5 : 0) };
    })
    .filter((r): r is { p: Product; tier: number; score: number } => !!r)
    .sort((a, b) => b.score - a.score);
  // only the products that really are what was searched for: if any product's name or type matches
  // every word, show just those ("wallet" → wallets, not a phone case whose description mentions one;
  // "keychain" → keychains, not a bracelet in "Jewellery & Keychains"); otherwise its category, then descriptions
  const top = Math.max(0, ...all.map((r) => r.tier));
  const scored = all.filter((r) => r.tier === top);

  // categories and product types whose names start with what was typed
  const groups: SuggestGroup[] = [];
  const startsWithQuery = (name: string) => {
    const n = normalise(name);
    return n.startsWith(q) || words(n).some((w) => w.startsWith(terms[last])) && terms.slice(0, -1).every((t) => n.includes(t));
  };
  for (const c of categories) {
    if (c.kind !== "category") continue;
    const count = list.filter((p) => p.category === c.slug).length;
    if (count && startsWithQuery(c.name)) groups.push({ label: c.name, href: `/category/${c.slug}`, count, kind: "category" });
  }
  const types = new Map<string, { cat: string; count: number }>();
  for (const p of list) {
    const t = types.get(p.type);
    if (t) t.count++;
    else types.set(p.type, { cat: p.category, count: 1 });
  }
  for (const [type, { cat, count }] of types) {
    if (startsWithQuery(type)) groups.push({ label: type, href: `/category/${cat}?type=${encodeURIComponent(type)}`, count, kind: "type" });
  }
  groups.sort((a, b) => b.count - a.count);
  return { products: scored.slice(0, limit).map((r) => r.p), groups: groups.slice(0, 4), total: scored.length, tier: top };
}
