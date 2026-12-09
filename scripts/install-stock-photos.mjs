/**
 * Downloads the free Unsplash photos listed in scripts/stock-photos.json and writes
 * optimised WebP files into public/placeholders using the filenames the site already uses.
 *
 *   node scripts/install-stock-photos.mjs
 *
 * Originals are cached in .stock-cache/ (git-ignored) so re-runs are fast.
 * Photos are free under the Unsplash License: https://unsplash.com/license
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const cfg = JSON.parse(readFileSync(join(root, "scripts", "stock-photos.json"), "utf8"));
const CACHE = join(root, ".stock-cache");
const OUT = join(root, "public", "placeholders");
mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

async function original(key) {
  const [token] = cfg.photos[key];
  // "pexels:<id>" = a free Pexels photo; anything else is an Unsplash photo token
  const pexels = token.startsWith("pexels:") ? token.slice(7) : null;
  const file = join(CACHE, pexels ? `pexels-${pexels}.jpg` : `${token}.jpg`);
  if (!existsSync(file)) {
    const url = pexels
      ? `https://images.pexels.com/photos/${pexels}/pexels-photo-${pexels}.jpeg?auto=compress&cs=tinysrgb&w=1600`
      : `https://images.unsplash.com/photo-${token}?w=1600&q=85&fm=jpg`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${key}: HTTP ${res.status} for ${url}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

/** variant 0 = smart crop; 1/2 = slightly zoomed alternative crops so reused photos don't look identical */
async function render(key, out, w, h, variant = 0, quality = 78) {
  const src = await original(key);
  let img = sharp(src).rotate();
  if (variant > 0) {
    const meta = await sharp(src).metadata();
    const zoom = 0.82;
    const cw = Math.round(meta.width * zoom);
    const ch = Math.round(meta.height * zoom);
    const left = variant === 1 ? 0 : meta.width - cw;
    const top = Math.round((meta.height - ch) / 2);
    img = img.extract({ left, top, width: cw, height: ch });
  }
  await img
    .resize(w, h, { fit: "cover", position: variant === 0 ? sharp.strategy.attention : "centre" })
    .modulate({ saturation: 1.03 })
    .webp({ quality })
    .toFile(join(OUT, out));
}

let n = 0;
const used = new Map(); // key -> times used, to vary crops of reused photos
for (const [slug, keys] of Object.entries(cfg.products)) {
  for (const [i, key] of keys.entries()) {
    const count = used.get(key) ?? 0;
    used.set(key, count + 1);
    await render(key, `${slug}-${i + 1}.webp`, 900, 900, count % 3);
    n++;
  }
}
for (const [slug, key] of Object.entries(cfg.categories)) {
  await render(key, `category-${slug}.webp`, 1200, 1200);
  n++;
}
for (const [i, key] of cfg.hero.entries()) {
  await render(key, `hero-${i + 1}.webp`, 1800, 1100, 0, 80);
  n++;
}

const credits = Object.entries(cfg.photos)
  .map(([key, [token, pageId]]) => `- ${key}: ${token.startsWith("pexels:") ? `https://www.pexels.com/photo/${token.slice(7)}/` : `https://unsplash.com/photos/${pageId}`}`)
  .join("\n");
writeFileSync(
  join(OUT, "CREDITS.md"),
  `# Photo credits\n\nDummy product photos from Unsplash and Pexels, free to use under the Unsplash License (https://unsplash.com/license) and the Pexels License (https://www.pexels.com/license/).\nReplace them with your own product photography before launch.\n\n${credits}\n`,
);
console.log(`Wrote ${n} images to ${OUT}`);
