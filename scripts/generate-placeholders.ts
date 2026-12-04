/**
 * Generates placeholder images into public/placeholders.
 * Run with:  npm run placeholders
 * Replace these files with real product photography whenever you have it —
 * filenames are referenced from src/data/products.ts.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { products } from "../src/data/products.ts";
import { categories } from "../src/data/categories.ts";

const OUT = join(process.cwd(), "public", "placeholders");
mkdirSync(OUT, { recursive: true });

const hues: Record<string, number> = {
  "wall-decoratives": 200,
  "wall-photo-frames": 25,
  "desk-decoratives": 150,
  "photo-albums-prints": 280,
  "home-decoratives": 340,
  "car-accessories": 215,
  "fashion-accessories": 10,
  "kids-zone": 50,
  "mobile-accessories": 260,
  "business-needs": 185,
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A little "photo" scene: sky, sun and hills, clipped to whatever shape it sits in. */
function scene(id: string, x: number, y: number, w: number, h: number, hue: number) {
  return `
  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="hsl(${hue},55%,78%)"/>
    <circle cx="${x + w * 0.72}" cy="${y + h * 0.3}" r="${Math.min(w, h) * 0.12}" fill="hsl(45,95%,70%)"/>
    <path d="M${x} ${y + h * 0.75} Q ${x + w * 0.3} ${y + h * 0.45} ${x + w * 0.6} ${y + h * 0.7} T ${x + w} ${y + h * 0.6} V ${y + h} H ${x} Z" fill="hsl(${hue},40%,45%)"/>
    <path d="M${x} ${y + h * 0.85} Q ${x + w * 0.4} ${y + h * 0.65} ${x + w} ${y + h * 0.88} V ${y + h} H ${x} Z" fill="hsl(${hue},45%,32%)"/>
  </g>`;
}

function productShape(kind: string, hue: number, v: number) {
  const s = (id: string, x: number, y: number, w: number, h: number) => scene(`${id}${v}`, x, y, w, h, (hue + v * 25) % 360);
  switch (kind) {
    case "frame":
      return `<rect x="200" y="150" width="400" height="480" rx="6" fill="hsl(25,35%,30%)"/><rect x="225" y="175" width="350" height="430" fill="#fff"/>${s("f", 250, 200, 300, 380)}`;
    case "canvas":
      return `<rect x="190" y="170" width="430" height="440" fill="hsl(${hue},20%,25%)" transform="skewY(-3)"/>${s("c", 180, 160, 430, 440)}`;
    case "acrylic":
      return `${s("a", 200, 180, 400, 400)}<rect x="200" y="180" width="400" height="400" fill="url(#gloss)"/><circle cx="215" cy="195" r="6" fill="#ccc"/><circle cx="585" cy="195" r="6" fill="#ccc"/><circle cx="215" cy="565" r="6" fill="#ccc"/><circle cx="585" cy="565" r="6" fill="#ccc"/>`;
    case "mug":
      return `<path d="M560 330 q90 0 90 90 t-90 90" stroke="#e8e8e8" stroke-width="34" fill="none"/><rect x="230" y="260" width="340" height="360" rx="24" fill="#f4f4f4"/>${s("m", 260, 320, 280, 220)}`;
    case "tshirt":
      return `<path d="M260 200 L340 170 Q400 210 460 170 L540 200 L620 290 L560 340 L540 320 L540 640 L260 640 L260 320 L240 340 L180 290 Z" fill="#fafafa" stroke="#ddd" stroke-width="3"/>${s("t", 320, 270, 160, 200)}`;
    case "phone":
      return `<rect x="280" y="120" width="240" height="500" rx="40" fill="#222"/>${s("p", 292, 132, 216, 476)}<rect x="300" y="140" width="80" height="110" rx="22" fill="#111" opacity=".85"/>`;
    case "cushion":
      return `<path d="M200 220 Q400 180 600 220 Q640 400 600 580 Q400 620 200 580 Q160 400 200 220 Z" fill="hsl(${hue},25%,92%)"/>${s("u", 250, 260, 300, 280)}`;
    case "keychain":
      return `<circle cx="400" cy="180" r="38" fill="none" stroke="#b5b5b5" stroke-width="10"/><rect x="390" y="210" width="20" height="60" fill="#b5b5b5"/><circle cx="400" cy="430" r="170" fill="#ddd"/>${s("k", 270, 300, 260, 260)}`;
    case "album":
      return `<rect x="190" y="180" width="420" height="440" rx="10" fill="hsl(${hue},30%,35%)"/><rect x="190" y="180" width="26" height="440" fill="hsl(${hue},30%,25%)"/>${s("b", 260, 240, 300, 300)}`;
    case "lamp":
      return `<rect x="250" y="560" width="300" height="60" rx="10" fill="hsl(30,40%,40%)"/><rect x="270" y="190" width="260" height="380" rx="14" fill="hsl(45,100%,90%)"/>${s("l", 290, 210, 220, 340)}<rect x="270" y="190" width="260" height="380" rx="14" fill="hsl(45,100%,70%)" opacity=".25"/>`;
    case "card":
      return `<rect x="220" y="230" width="380" height="300" rx="10" fill="#fff" transform="rotate(-6 400 380)" stroke="#e5e5e5"/><rect x="200" y="210" width="380" height="300" rx="10" fill="#fff" stroke="#e5e5e5"/>${s("d", 220, 230, 340, 260)}`;
    default:
      return `<rect x="180" y="180" width="440" height="440" rx="18" fill="#fff" stroke="#e5e5e5"/>${s("g", 200, 200, 400, 400)}`;
  }
}

function productSvg(name: string, kind: string, hue: number, v: number) {
  const bg = `hsl(${hue},${30 + v * 8}%,${94 - v * 3}%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="800" height="800" fill="${bg}"/>
  <ellipse cx="400" cy="690" rx="260" ry="24" fill="#000" opacity=".07"/>
  <g transform="${v === 2 ? "rotate(-4 400 400) translate(0 10)" : v === 3 ? "scale(.9) translate(44 30)" : ""}">${productShape(kind, hue, v)}</g>
</svg>`;
}

function heroSvg(i: number) {
  const W = 960;
  const H = 720;
  const bg = ["#f6dfe6", "#ffe9c9", "#dbe9dc"][i];
  const hues = [
    [340, 20, 280],
    [30, 200, 340],
    [140, 200, 30],
  ][i];
  const frames = [
    { x: 120, y: 150, w: 330, h: 410, r: -8 },
    { x: 520, y: 110, w: 330, h: 410, r: 7 },
    { x: 330, y: 250, w: 320, h: 380, r: -1 },
  ];
  const cards = frames
    .map(
      (c, k) =>
        `<g transform="rotate(${c.r} ${c.x + c.w / 2} ${c.y + c.h / 2})"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="14" fill="#fff" filter="url(#sh)"/>${scene(`hs${i}${k}`, c.x + 18, c.y + 18, c.w - 36, c.h - 80, hues[k])}</g>`,
    )
    .join("");
  const heart = (x: number, y: number, sc: number, col: string) =>
    `<path transform="translate(${x} ${y}) scale(${sc})" d="M0 6C0-4 14-4 14 6C14-4 28-4 28 6C28 16 14 24 14 28C14 24 0 16 0 6Z" fill="${col}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#3b1020" flood-opacity=".18"/></filter></defs>
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <circle cx="820" cy="620" r="220" fill="#fff" opacity=".35"/>
  <circle cx="80" cy="60" r="160" fill="#fff" opacity=".3"/>
  ${cards}
  ${heart(820, 90, 2.2, "#9c2a4f")}${heart(70, 600, 1.6, "#f5b041")}${heart(880, 420, 1.2, "#f5b041")}
</svg>`;
}

function categorySvg(_name: string, hue: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
  <rect width="400" height="400" fill="hsl(${hue},45%,90%)"/>
  <rect x="70" y="70" width="260" height="260" rx="18" fill="#fff"/>
  ${scene("cat", 86, 86, 228, 228, hue)}
</svg>`;
}

async function write(file: string, svg: string, quality = 72) {
  await sharp(Buffer.from(svg)).webp({ quality }).toFile(join(OUT, file));
}

async function main() {
  let n = 0;
  for (const p of products) {
    const hue = hues[p.category] ?? 200;
    for (const v of [1, 2, 3]) {
      await write(`${p.slug}-${v}.webp`, productSvg(p.name, p.personalisation.mockup, hue, v));
      n++;
    }
  }
  for (const c of categories) {
    await write(`category-${c.slug}.webp`, categorySvg(c.name, hues[c.slug] ?? (c.slug.length * 37) % 360));
    n++;
  }
  for (const i of [0, 1, 2]) {
    await write(`hero-${i + 1}.webp`, heroSvg(i), 80);
    n++;
  }
  // tiny neutral blur placeholder
  writeFileSync(join(OUT, "README.txt"), "Placeholder images generated by scripts/generate-placeholders.ts. Replace freely.\n");
  console.log(`Generated ${n} images in ${OUT}`);
}

main();
