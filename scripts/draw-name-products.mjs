/**
 * Draws the product images for the name-only products (name pencils, engraved metal pens)
 * into public/placeholders/<slug>-1..3.webp. Original artwork, made here; replace with real
 * product photography whenever you have it.
 *
 *   node scripts/draw-name-products.mjs
 */
import sharp from "sharp";
import { join } from "node:path";

const OUT = join(process.cwd(), "public", "placeholders");
const S = 900;

const defs = `
  <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="tight" x="-10%" y="-10%" width="120%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>
  <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#E9D2AE"/><stop offset="1" stop-color="#D2B184"/>
  </linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F4F6F8"/><stop offset=".45" stop-color="#C3C8CE"/><stop offset="1" stop-color="#8E959D"/>
  </linearGradient>
  <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".25"/>
  </linearGradient>`;

/** one pencil lying along +x, length L, with the name printed on the barrel */
function pencil(x, y, L, angle, body, name, ink = "#fff") {
  const h = 30;
  return `
  <g transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="6" y="${h - 4}" width="${L}" height="14" rx="7" fill="#000" opacity=".22" filter="url(#tight)"/>
    <rect x="0" y="0" width="34" height="${h}" rx="6" fill="#F08DA0"/>
    <rect x="30" y="0" width="16" height="${h}" fill="#C7CBD0"/>
    <rect x="33" y="0" width="2" height="${h}" fill="#9AA0A6"/><rect x="40" y="0" width="2" height="${h}" fill="#9AA0A6"/>
    <rect x="46" y="0" width="${L - 110}" height="${h}" fill="${body}"/>
    <rect x="46" y="0" width="${L - 110}" height="${h}" fill="url(#shine)"/>
    <path d="M${L - 64} 0 L${L} ${h / 2} L${L - 64} ${h} Z" fill="url(#wood)"/>
    <path d="M${L - 18} ${h / 2 - 5} L${L} ${h / 2} L${L - 18} ${h / 2 + 5} Z" fill="#2B2B2B"/>
    <text x="${46 + (L - 110) / 2}" y="${h / 2 + 6}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="17" letter-spacing="4" fill="${ink}">${name}</text>
  </g>`;
}

/** one metal pen lying along +x */
function pen(x, y, L, angle, body, text, ink = "#E8EAED") {
  const h = 26;
  return `
  <g transform="translate(${x} ${y}) rotate(${angle})">
    <rect x="10" y="${h - 2}" width="${L - 20}" height="14" rx="7" fill="#000" opacity=".25" filter="url(#tight)"/>
    <rect x="0" y="0" width="${L - 70}" height="${h}" rx="${h / 2}" fill="${body}"/>
    <rect x="0" y="0" width="${L - 70}" height="${h}" rx="${h / 2}" fill="url(#shine)"/>
    <rect x="${L * 0.36}" y="0" width="12" height="${h}" fill="url(#metal)"/>
    <rect x="8" y="-6" width="${L * 0.3}" height="7" rx="3.5" fill="url(#metal)"/>
    <path d="M${L - 72} 2 L${L - 6} ${h / 2 - 2} Q${L} ${h / 2} ${L - 6} ${h / 2 + 2} L${L - 72} ${h - 2} Z" fill="url(#metal)"/>
    <text x="${L * 0.62}" y="${h / 2 + 5}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="15" fill="${ink}">${text}</text>
  </g>`;
}

const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><defs>${defs}${bg.defs ?? ""}</defs>${bg.fill}${body}</svg>`;
const plain = (a, b) => ({
  defs: `<radialGradient id="bg" cx=".45" cy=".35" r=".9"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`,
  fill: `<rect width="${S}" height="${S}" fill="url(#bg)"/>`,
});

const PENCIL_COLOURS = ["#1F1F1F", "#2F6FE0", "#1F1F1F", "#E9504F", "#1F1F1F", "#2FA66B", "#1F1F1F", "#F2B705"];

const images = {
  "personalised-name-pencils": [
    // 1: a printed box with the pencils fanned out of it
    svg(plain("#FFF8EE", "#F1E3CF"), `
      <g transform="translate(140 470) rotate(-14)">
        <rect x="18" y="150" width="520" height="40" rx="20" fill="#000" opacity=".18" filter="url(#soft)"/>
        <rect x="0" y="0" width="540" height="170" rx="18" fill="#2F8CE0"/>
        <rect x="0" y="0" width="540" height="170" rx="18" fill="url(#shine)"/>
        <text x="40" y="78" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="58" fill="#fff">10</text>
        <text x="40" y="118" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="26" letter-spacing="3" fill="#fff">PENCILS</text>
        <text x="300" y="100" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#fff">Arjun&#8217;s</text>
        <text x="300" y="132" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="16" letter-spacing="4" fill="#DDEBFA">HUGS &amp; GIFTS</text>
      </g>
      ${[0, 1, 2, 3, 4].map((i) => pencil(250 + i * 8, 190 + i * 52, 560, -14, PENCIL_COLOURS[i], "ARJUN")).join("")}
    `),
    // 2: a neat row of pencils, mixed colours, name on each
    svg(plain("#F7FAFE", "#E3ECF6"), PENCIL_COLOURS.map((c, i) => pencil(110, 150 + i * 78, 690, 0, c, "ARJUN", c === "#F2B705" ? "#3a2a18" : "#fff")).join("")),
    // 3: close-up, three pencils at an angle
    svg(plain("#FDF3F4", "#F3DCE0"), [0, 1, 2].map((i) => pencil(60, 300 + i * 120, 860, -18, ["#1F1F1F", "#E9504F", "#2F6FE0"][i], "MYRA KAPOOR")).join("")),
  ],
  "engraved-metal-name-pen": [
    // 1: four pens on a stone-grey board
    svg(plain("#EEF0F2", "#C9CDD3"), [["#1E1E1E"], ["#C9CDD2", "#3a3a3a"], ["#1F3A6E"], ["#B3202B"]].map(([c, ink], i) => pen(180 + i * 40, 180 + i * 140, 600, 28, c, "Aarav Mehta", ink)).join("")),
    // 2: one pen in an open gift box
    svg(plain("#F6F1EA", "#E2D6C6"), `
      <rect x="150" y="300" width="600" height="330" rx="22" fill="#000" opacity=".22" filter="url(#soft)"/>
      <rect x="140" y="270" width="620" height="330" rx="20" fill="#1C2B4A"/>
      <rect x="170" y="300" width="560" height="270" rx="12" fill="#22365C"/>
      <rect x="200" y="410" width="500" height="50" rx="25" fill="#16223B"/>
      ${pen(205, 420, 490, 0, "#1E1E1E", "With love, Papa")}
      <text x="450" y="700" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="22" letter-spacing="6" fill="#7A6A55">GIFT BOX INCLUDED</text>
    `),
    // 3: close-up of the engraving
    svg(plain("#F4F5F7", "#D9DDE2"), `
      <g transform="translate(-260 250) scale(2.2)">${pen(0, 60, 560, 0, "#1E1E1E", "Aarav Mehta")}</g>
      <text x="450" y="720" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="24" letter-spacing="5" fill="#6B7280">LASER ENGRAVED</text>
    `),
  ],
};

for (const [slug, list] of Object.entries(images)) {
  for (const [i, s] of list.entries()) {
    await sharp(Buffer.from(s)).webp({ quality: 86 }).toFile(join(OUT, `${slug}-${i + 1}.webp`));
  }
}
console.log("drew", Object.values(images).flat().length, "images");
