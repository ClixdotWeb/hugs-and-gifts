/**
 * Draws product images for the catalogue additions into public/placeholders/<slug>-1..3.webp:
 * each product drawn in a soft studio style with our sample family photos inside it.
 * Original artwork, made here. Replace any file with real product photography when you have it.
 *
 *   node scripts/draw-catalogue.mjs            (all products listed below)
 *   node scripts/draw-catalogue.mjs <slug>…    (just these)
 */
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const OUT = join(root, "public", "placeholders");
const S = 900;

// sample photos, embedded as JPEG (the SVG renderer can't read WebP) so it needs no file access
const PH = await Promise.all(
  Array.from({ length: 12 }, async (_, i) => {
    const buf = await sharp(readFileSync(join(root, "public", "pictures", "samples", `family-${i + 1}.webp`))).jpeg({ quality: 90 }).toBuffer();
    return "data:image/jpeg;base64," + buf.toString("base64");
  }),
);
let clipN = 0;
/** a photo, cover-fitted into a box, clipped to rect / circle / heart / custom path */
function photo(i, x, y, w, h, { r = 0, shape = "rect", path } = {}) {
  const id = `c${clipN++}`;
  const clip =
    path ??
    (shape === "circle"
      ? `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"/>`
      : shape === "heart"
        ? `<path d="M${x + w / 2} ${y + h} C${x - w * 0.1} ${y + h * 0.55} ${x} ${y + h * 0.05} ${x + w * 0.27} ${y + h * 0.05} C${x + w * 0.42} ${y + h * 0.05} ${x + w / 2} ${y + h * 0.18} ${x + w / 2} ${y + h * 0.24} C${x + w / 2} ${y + h * 0.18} ${x + w * 0.58} ${y + h * 0.05} ${x + w * 0.73} ${y + h * 0.05} C${x + w} ${y + h * 0.05} ${x + w * 1.1} ${y + h * 0.55} ${x + w / 2} ${y + h} Z"/>`
        : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`);
  return `<clipPath id="${id}">${clip}</clipPath><image href="${PH[i % PH.length]}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`;
}
const shadow = (cx, cy, rx, ry, o = 0.18) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}" filter="url(#blur)"/>`;
const dropRect = (x, y, w, h, r = 8, o = 0.22) => `<rect x="${x + 10}" y="${y + 18}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity="${o}" filter="url(#blur)"/>`;
const T = (x, y, s, txt, { fill = "#1d3557", size = 28, weight = 700, family = "Georgia, serif", italic = false, spacing = 0, anchor = "middle" } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${family}" font-size="${size * s}" font-weight="${weight}" ${italic ? 'font-style="italic"' : ""} letter-spacing="${spacing}" fill="${fill}">${txt}</text>`;
const GOLD = `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E27A"/><stop offset=".5" stop-color="#D6A93B"/><stop offset="1" stop-color="#A9781F"/></linearGradient>`;
const STEEL = `<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F6F8"/><stop offset=".5" stop-color="#C3C8CE"/><stop offset="1" stop-color="#8E959D"/></linearGradient>`;
const GLOSS = `<linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient>`;

/* ── the products ── (p = first photo index, v = variant 1..3) */
const frame = (border, inner = "#fff", extra = () => "") => (p) => `
  ${dropRect(255, 150, 390, 560, 6)}
  <rect x="255" y="150" width="390" height="560" rx="4" fill="${border}"/>
  <rect x="285" y="180" width="330" height="500" fill="${inner}"/>
  ${photo(p, 300, 195, 300, 470)}
  ${extra()}
  <rect x="285" y="180" width="330" height="500" fill="url(#gloss)" opacity=".6"/>`;

const DRAW = {
  "acrylic-photo-wall-clock": (p) => `
    ${dropRect(225, 175, 450, 450, 225)}
    ${photo(p, 225, 175, 450, 450, { shape: "circle" })}
    <circle cx="450" cy="400" r="225" fill="url(#gloss)"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<rect x="${450 + Math.sin(a) * 195 - 4}" y="${400 - Math.cos(a) * 195 - 14}" width="8" height="28" rx="3" fill="#fff" transform="rotate(${i * 30} ${450 + Math.sin(a) * 195} ${400 - Math.cos(a) * 195})"/>`; }).join("")}
    <rect x="444" y="270" width="12" height="140" rx="6" fill="#1d1d1d" transform="rotate(35 450 400)"/>
    <rect x="445" y="310" width="10" height="100" rx="5" fill="#1d1d1d" transform="rotate(-70 450 400)"/>
    <circle cx="450" cy="400" r="12" fill="#1d1d1d"/>`,
  "acrylic-door-nameplate": (p) => `
    <rect x="0" y="0" width="900" height="900" fill="#7A5236"/><rect x="0" y="0" width="900" height="900" fill="url(#gloss)" opacity=".2"/>
    ${dropRect(150, 300, 600, 300, 14, 0.35)}
    <rect x="150" y="300" width="600" height="300" rx="14" fill="#151515"/>
    ${photo(p, 180, 330, 200, 240, { r: 10 })}
    ${T(560, 440, 1, "The Sharmas", { fill: "#F2F2F2", size: 46 })}
    ${T(560, 500, 1, "FLAT 402", { fill: "#BDBDBD", size: 24, family: "Arial", spacing: 6 })}
    <rect x="150" y="300" width="600" height="300" rx="14" fill="url(#gloss)"/>
    ${[[170, 320], [730, 320], [170, 580], [730, 580]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="url(#steel)"/>`).join("")}`,
  "royal-monogram-nameplate": () => `
    <rect width="900" height="900" fill="#5B3B2A"/><rect width="900" height="900" fill="url(#gloss)" opacity=".15"/>
    ${dropRect(230, 170, 440, 520, 10, 0.35)}
    ${T(450, 640, 1, "A", { fill: "url(#gold)", size: 560 })}
    <rect x="160" y="400" width="580" height="110" rx="8" fill="#141414"/>
    ${T(450, 478, 1, "ANJALI", { fill: "url(#gold)", size: 64, family: "Georgia, serif", spacing: 10 })}`,
  "acrylic-photo-cutout": (p) => `
    ${shadow(450, 760, 240, 26)}
    <path d="M230 740 C220 520 250 300 330 220 C380 160 520 160 570 220 C650 300 690 520 670 740 Z" fill="#fff" opacity=".9"/>
    ${photo(p, 220, 170, 460, 580, { path: '<path d="M245 730 C235 520 262 310 338 236 C386 180 514 180 562 236 C638 310 665 520 655 730 Z"/>' })}
    <path d="M230 740 C220 520 250 300 330 220 C380 160 520 160 570 220 C650 300 690 520 670 740 Z" fill="url(#gloss)"/>
    <rect x="300" y="735" width="300" height="34" rx="8" fill="#E7EDF3" stroke="#C9D3DD"/>`,
  "transparent-acrylic-frame": (p) => `
    <rect width="900" height="900" fill="#E9E4DC"/>
    ${dropRect(180, 160, 540, 580, 6, 0.16)}
    <rect x="180" y="160" width="540" height="580" rx="6" fill="#fff" opacity=".22" stroke="#fff" stroke-opacity=".7"/>
    ${photo(p, 240, 220, 420, 460)}
    <rect x="180" y="160" width="540" height="580" rx="6" fill="url(#gloss)"/>
    ${[[205, 185], [695, 185], [205, 715], [695, 715]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="url(#steel)"/>`).join("")}`,
  "extra-large-acrylic-frame": (p) => `
    <rect width="900" height="900" fill="#EEE9E2"/>
    <rect x="0" y="690" width="900" height="210" fill="#E2DBD1"/>
    ${dropRect(120, 110, 660, 440, 6, 0.18)}
    ${photo(p, 120, 110, 660, 440)}
    <rect x="120" y="110" width="660" height="440" fill="url(#gloss)"/>
    <rect x="170" y="640" width="560" height="120" rx="40" fill="#B9A58C"/><rect x="190" y="600" width="520" height="70" rx="30" fill="#CDBBA3"/>`,
  "love-letters-photo-wall-art": (p) => `
    ${[0, 1, 2, 3].map((k) => { const x = 95 + k * 185; return `${dropRect(x, 330, 165, 165, 8, 0.15)}<rect x="${x}" y="330" width="165" height="165" rx="8" fill="#fff"/>${k === 1 || k === 3 ? photo(p + k, x + 10, 340, 145, 145, { r: 4 }) : T(x + 82, 465, 1, k === 0 ? "L" : "V", { size: 130, fill: "#1d3557" })}<rect x="${x}" y="330" width="165" height="165" rx="8" fill="url(#gloss)"/>`; }).join("")}`,
  "shaped-acrylic-photo-frame": (p) => `
    ${shadow(450, 720, 230, 24)}
    ${photo(p, 200, 170, 500, 480, { shape: "heart" })}
    ${T(450, 760, 1, "Arjun &amp; Meera", { size: 40, italic: true, fill: "#8A3B55" })}`,
  "hearts-effect-photo-frame": frame("#1B1B1B", "#fff", () => Array.from({ length: 14 }, (_, i) => `<path transform="translate(${310 + ((i * 67) % 270)} ${210 + ((i * 113) % 430)}) scale(${0.6 + (i % 3) * 0.3})" d="M0 6C0-4 14-4 14 6C14-4 28-4 28 6C28 16 14 24 14 28C14 24 0 16 0 6Z" fill="#fff" opacity=".75"/>`).join("")),
  "glitter-photo-frame": frame("#C9A13B", "#fff", () => Array.from({ length: 60 }, (_, i) => `<circle cx="${255 + ((i * 97) % 390)}" cy="${i % 2 ? 150 + ((i * 53) % 30) : 680 + ((i * 41) % 30)}" r="${1.5 + (i % 3)}" fill="#FFF6C8"/>`).join("")),
  "glossy-photo-frame": frame("#1B1B1B"),
  "matte-photo-frame": (p) => frame("#2B2B2B", "#F3F1ED")(p).replace('fill="url(#gloss)" opacity=".6"', 'fill="#fff" opacity="0"'),
  "aluminium-photo-frame": (p) => `
    ${dropRect(230, 170, 440, 560, 4, 0.2)}
    <rect x="230" y="170" width="440" height="560" rx="3" fill="url(#steel)"/>
    ${photo(p, 238, 178, 424, 544)}
    <rect x="238" y="178" width="424" height="544" fill="url(#gloss)" opacity=".5"/>`,
  "miniature-photo-stand": (p) => `
    ${shadow(450, 700, 200, 20)}
    <path d="M450 250 L330 690 M450 250 L570 690 M450 260 L455 690" stroke="#B88A5A" stroke-width="16" stroke-linecap="round"/>
    <rect x="300" y="560" width="300" height="18" rx="6" fill="#A57749"/>
    ${dropRect(320, 300, 260, 260, 6, 0.2)}<rect x="320" y="300" width="260" height="260" rx="6" fill="#fff"/>${photo(p, 332, 312, 236, 236, { r: 4 })}`,
  "hanging-acrylic-photo-stand": (p) => `
    ${shadow(450, 760, 300, 22)}
    <rect x="150" y="730" width="600" height="30" rx="10" fill="#B88A5A"/><rect x="190" y="190" width="20" height="550" fill="#A57749"/><rect x="690" y="190" width="20" height="550" fill="#A57749"/>
    <rect x="170" y="180" width="560" height="22" rx="8" fill="#B88A5A"/>
    ${[0, 1, 2].map((k) => { const x = 250 + k * 150; return `<line x1="${x + 60}" y1="200" x2="${x + 60}" y2="330" stroke="#9AA0A6" stroke-width="3"/>${photo(p + k, x, 330, 120, 120, { r: 8 })}<rect x="${x}" y="330" width="120" height="120" rx="8" fill="url(#gloss)"/>`; }).join("")}`,
  "3d-illusion-name-lamp": () => `
    <rect width="900" height="900" fill="#111827"/>
    <circle cx="450" cy="380" r="300" fill="#FFC56B" opacity=".08" filter="url(#blur)"/>
    <path d="M250 160 H650 V600 H250 Z" fill="#fff" opacity=".04" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>
    ${T(450, 420, 1, "Aarav", { size: 120, italic: true, fill: "none", weight: 400 }).replace('fill="none"', 'fill="none" stroke="#FFD38A" stroke-width="3"')}
    <path d="M330 300 q120 -80 240 0" stroke="#FFD38A" stroke-width="3" fill="none"/>
    <rect x="290" y="600" width="320" height="70" rx="14" fill="#2A2A2A"/><rect x="290" y="600" width="320" height="8" rx="4" fill="#FFC56B" opacity=".9"/>`,
  "snapbook-mini-album": (p) => `
    ${dropRect(180, 300, 540, 360, 10, 0.2)}
    <rect x="180" y="300" width="540" height="360" rx="10" fill="#F4EEE6"/>
    <rect x="180" y="300" width="22" height="360" fill="#D9CFC2"/>
    ${photo(p, 240, 335, 440, 230, { r: 6 })}
    ${T(460, 620, 1, "Our Little Trip", { size: 30, italic: true })}`,
  "photo-phone-charging-holder": (p) => `
    <rect width="900" height="900" fill="#F1ECE6"/>
    <rect x="590" y="430" width="120" height="180" rx="12" fill="#FFFFFF" stroke="#DDD6CC"/><circle cx="630" cy="500" r="9" fill="#999"/><circle cx="670" cy="500" r="9" fill="#999"/>
    <rect x="370" y="150" width="190" height="330" rx="26" fill="#222"/><rect x="380" y="160" width="170" height="310" rx="20" fill="#3B4252"/>
    ${dropRect(330, 330, 270, 280, 18, 0.2)}<rect x="330" y="330" width="270" height="280" rx="18" fill="#fff"/>${photo(p, 345, 345, 240, 250, { r: 12 })}<rect x="330" y="330" width="270" height="280" rx="18" fill="url(#gloss)"/>
    <path d="M465 610 C465 700 560 700 600 610" stroke="#EDEDED" stroke-width="10" fill="none"/>`,
  "photo-luggage-tags": (p) => `
    ${[0, 1].map((k) => { const x = 210 + k * 250; return `<g transform="rotate(${k ? 8 : -8} ${x + 110} 450)">${dropRect(x, 260, 220, 360, 20, 0.2)}<rect x="${x}" y="260" width="220" height="360" rx="20" fill="#fff"/>${photo(p + k, x + 18, 330, 184, 230, { r: 12 })}<circle cx="${x + 110}" cy="295" r="14" fill="#F1F1F1" stroke="#DDD"/><path d="M${x + 110} 281 C${x + 90} 180 ${x + 160} 160 ${x + 150} 120" stroke="#7A4E2D" stroke-width="12" fill="none" stroke-linecap="round"/>${T(x + 110, 595, 1, "SHARMA", { size: 18, family: "Arial", spacing: 4, fill: "#555" })}</g>`; }).join("")}`,
  "photo-sipper-bottle": (p) => `
    ${shadow(450, 790, 140, 18)}
    <rect x="345" y="150" width="210" height="90" rx="30" fill="#2B2B2B"/><rect x="420" y="105" width="60" height="60" rx="16" fill="#2B2B2B"/>
    <rect x="330" y="230" width="240" height="560" rx="56" fill="url(#steel)"/>
    ${photo(p, 330, 330, 240, 360)}
    <rect x="330" y="230" width="240" height="560" rx="56" fill="url(#gloss)"/>`,
  "photo-christmas-ornament": (p) => `
    <rect width="900" height="900" fill="#1F3D2B"/>
    ${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 131) % 900}" cy="${(i * 211) % 900}" r="${2 + (i % 3)}" fill="#FFE9A8" opacity=".6"/>`).join("")}
    <path d="M450 80 L450 250" stroke="#C62632" stroke-width="14"/><path d="M450 120 q-60 -60 -90 0 q60 30 90 0 q60 30 90 0 q-30 -60 -90 0" fill="#C62632"/>
    ${dropRect(300, 250, 300, 390, 30, 0.35)}<rect x="300" y="250" width="300" height="390" rx="30" fill="#E8C9A0"/>
    ${photo(p, 330, 290, 240, 240, { r: 18 })}
    ${T(450, 590, 1, "Myra · 2027", { size: 30, italic: true, fill: "#7A1F2B" })}`,
  "camera-film-roll-keychain": (p) => `
    <circle cx="210" cy="300" r="46" fill="none" stroke="url(#steel)" stroke-width="12"/>
    <rect x="200" y="340" width="20" height="60" fill="url(#steel)"/>
    ${dropRect(140, 390, 150, 210, 20, 0.2)}<rect x="140" y="390" width="150" height="210" rx="20" fill="#2B2B2B"/><rect x="140" y="440" width="150" height="110" fill="#F2B705"/>${T(215, 505, 1, "FILM", { size: 30, family: "Arial", fill: "#2B2B2B" })}
    <rect x="285" y="430" width="560" height="140" fill="#2A1E14"/>
    ${Array.from({ length: 14 }, (_, i) => `<rect x="${292 + i * 40}" y="436" width="22" height="12" rx="2" fill="#E8D9B8"/><rect x="${292 + i * 40}" y="552" width="22" height="12" rx="2" fill="#E8D9B8"/>`).join("")}
    ${[0, 1, 2, 3].map((k) => photo(p + k, 300 + k * 135, 455, 120, 90, { r: 3 })).join("")}`,
  "photo-charm-bracelet": (p) => `
    ${shadow(450, 700, 260, 22, 0.12)}
    <ellipse cx="450" cy="470" rx="250" ry="150" fill="none" stroke="url(#steel)" stroke-width="10" stroke-dasharray="14 8"/>
    ${dropRect(370, 520, 160, 160, 80, 0.2)}<circle cx="450" cy="600" r="86" fill="url(#steel)"/>
    ${photo(p, 374, 524, 152, 152, { shape: "circle" })}<circle cx="450" cy="600" r="76" fill="url(#gloss)"/>`,
  "name-pen-keychain-set": () => `
    ${dropRect(150, 260, 600, 380, 22, 0.25)}
    <rect x="150" y="260" width="600" height="380" rx="22" fill="#1C2B4A"/><rect x="180" y="290" width="540" height="320" rx="14" fill="#22365C"/>
    <rect x="210" y="350" width="480" height="40" rx="20" fill="#16223B"/>
    <rect x="220" y="356" width="400" height="28" rx="14" fill="#1E1E1E"/><path d="M620 358 L680 370 L620 382 Z" fill="url(#steel)"/>${T(420, 376, 1, "Abhishek", { size: 16, italic: true, fill: "#E8EAED" })}
    <circle cx="300" cy="500" r="34" fill="none" stroke="url(#steel)" stroke-width="8"/><rect x="330" y="460" width="230" height="80" rx="14" fill="url(#steel)"/>${T(445, 510, 1, "Abhishek", { size: 22, italic: true, fill: "#33373C" })}`,
  "acrylic-writing-pad": (p) => `
    ${dropRect(240, 140, 420, 620, 18, 0.22)}
    <rect x="240" y="140" width="420" height="620" rx="18" fill="#EAF2FB" stroke="#C9D8E8"/>
    ${photo(p, 270, 250, 360, 360, { r: 10 })}
    ${T(450, 690, 1, "MYRA", { size: 46, family: "Arial", spacing: 8 })}
    <rect x="370" y="115" width="160" height="70" rx="14" fill="url(#steel)"/>
    <rect x="240" y="140" width="420" height="620" rx="18" fill="url(#gloss)"/>`,
  "acrylic-photo-phone-stand": (p) => `
    ${shadow(450, 720, 230, 20)}
    <path d="M240 700 L660 700 L600 650 L300 650 Z" fill="#E7EDF3" stroke="#C9D3DD"/>
    ${dropRect(300, 200, 300, 450, 14, 0.15)}${photo(p, 300, 200, 300, 450, { r: 14 })}<rect x="300" y="200" width="300" height="450" rx="14" fill="url(#gloss)"/>
    <rect x="335" y="300" width="230" height="400" rx="28" fill="#1F2937" opacity=".92"/><rect x="345" y="312" width="210" height="376" rx="22" fill="#5A6B86"/>`,
  "prescription-pads": () => pad("Dr. Ananya Rao", "MBBS, MD · Reg. 45821", "℞"),
  "custom-bill-books": () => pad("Sri Lakshmi Stores", "GSTIN 36ABCDE1234F1Z5", "BILL"),
  "cash-receipt-books": () => pad("Green Leaf Traders", "Cash Receipt · No. 0421", "₹"),
  "payment-voucher-books": () => pad("Nova Interiors", "Payment Voucher · No. 118", "PV"),
  "printed-envelopes": () => `
    ${[0, 1, 2].map((k) => `<g transform="rotate(${-8 + k * 8} 450 450)">${dropRect(170, 300 + k * 14, 560, 300, 8, 0.12)}<rect x="170" y="${300 + k * 14}" width="560" height="300" rx="8" fill="#fff" stroke="#E2E2E2"/><path d="M170 ${300 + k * 14} L450 ${470 + k * 14} L730 ${300 + k * 14}" fill="none" stroke="#E2E2E2" stroke-width="3"/></g>`).join("")}
    <circle cx="250" cy="560" r="34" fill="#2E67A5"/>${T(250, 572, 1, "N", { size: 36, fill: "#fff", family: "Arial" })}${T(300, 568, 1, "Nova Interiors", { size: 24, anchor: "start" })}`,
  "logo-pin-badges": () => `
    ${[[300, 380, 150, "#C62632"], [560, 330, 120, "#2E67A5"], [520, 600, 110, "#F2B705"]].map(([x, y, r, c]) => `${shadow(x + 10, y + r - 10, r * 0.9, 18)}<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gloss)"/>${T(x, y + r * 0.12, 1, "YOUR LOGO", { size: r * 0.2, family: "Arial", fill: "#fff", weight: 800 })}`).join("")}`,
  "logo-polo-t-shirt": () => `
    ${shadow(450, 800, 250, 20, 0.1)}
    <path d="M300 170 L390 140 Q450 175 510 140 L600 170 L710 270 L640 340 L610 310 L610 780 L290 780 L290 310 L260 340 L190 270 Z" fill="#1F2937"/>
    <path d="M390 140 L450 230 L510 140" fill="#111827"/><rect x="440" y="200" width="20" height="90" fill="#374151"/>
    <circle cx="545" cy="300" r="30" fill="#2E67A5"/>${T(545, 311, 1, "N", { size: 30, family: "Arial", fill: "#fff" })}`,
  "premium-metal-logo-keychain": () => `
    <circle cx="450" cy="200" r="56" fill="none" stroke="url(#steel)" stroke-width="14"/>
    <rect x="438" y="250" width="24" height="60" fill="url(#steel)"/>
    ${dropRect(330, 300, 240, 340, 40, 0.25)}<rect x="330" y="300" width="240" height="340" rx="40" fill="#1E1E1E"/><rect x="345" y="315" width="210" height="310" rx="30" fill="none" stroke="url(#steel)" stroke-width="4"/>
    ${T(450, 490, 1, "N", { size: 120, fill: "url(#steel)", family: "Arial" })}${T(450, 560, 1, "NOVA", { size: 30, fill: "url(#steel)", family: "Arial", spacing: 8 })}`,
  "wall-photo-calendar": (p) => `
    ${dropRect(230, 120, 440, 660, 6, 0.18)}
    <rect x="230" y="120" width="440" height="660" rx="6" fill="#fff"/>
    ${photo(p, 250, 140, 400, 320)}
    ${T(450, 505, 1, "JANUARY 2027", { size: 24, family: "Arial", spacing: 4 })}
    ${Array.from({ length: 35 }, (_, i) => `<text x="${275 + (i % 7) * 58}" y="${555 + Math.floor(i / 7) * 42}" font-family="Arial" font-size="18" fill="${i % 7 === 0 ? "#C62632" : "#374151"}">${i < 31 ? i + 1 : ""}</text>`).join("")}
    ${Array.from({ length: 20 }, (_, i) => `<circle cx="${262 + i * 20}" cy="120" r="5" fill="none" stroke="#555" stroke-width="3"/>`).join("")}`,
};

function pad(title, sub, mark) {
  return `
    ${[2, 1, 0].map((k) => `${dropRect(250 + k * 14, 160 + k * 12, 400, 560, 6, 0.1)}<rect x="${250 + k * 14}" y="${160 + k * 12}" width="400" height="560" rx="6" fill="${k ? "#F2F4F7" : "#fff"}" stroke="#E2E5EA"/>`).join("")}
    <rect x="250" y="160" width="400" height="110" rx="6" fill="#EAF2FB"/>
    <circle cx="300" cy="215" r="30" fill="#2E67A5"/>${T(300, 226, 1, mark, { size: mark.length > 2 ? 16 : 28, fill: "#fff", family: "Arial" })}
    ${T(345, 210, 1, title, { size: 24, anchor: "start" })}${T(345, 240, 1, sub, { size: 14, anchor: "start", family: "Arial", weight: 400, fill: "#6B7280" })}
    ${Array.from({ length: 9 }, (_, i) => `<rect x="280" y="${320 + i * 40}" width="340" height="2" fill="#E5E7EB"/>`).join("")}`;
}

const BGS = [
  ["#F7F9FC", "#E3EAF3"],
  ["#FBF6EF", "#EDE2D3"],
  ["#F6F3FB", "#E4DDF0"],
];

function svg(slug, v) {
  clipN = 0;
  const [a, b] = BGS[(v - 1) % 3];
  const body = DRAW[slug]((slug.length + v * 3) % 12);
  const tf = v === 2 ? "rotate(-3 450 450)" : v === 3 ? "translate(450 450) scale(1.22) translate(-450 -450)" : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <radialGradient id="bg" cx=".45" cy=".35" r=".9"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>
    <filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    ${GOLD}${STEEL}${GLOSS}
  </defs>
  <rect width="${S}" height="${S}" fill="url(#bg)"/>
  <g transform="${tf}">${body}</g>
</svg>`;
}

const only = process.argv.slice(2);
const slugs = only.length ? only : Object.keys(DRAW);
for (const slug of slugs) {
  if (!DRAW[slug]) throw new Error(`no drawing for ${slug}`);
  for (const v of [1, 2, 3]) await sharp(Buffer.from(svg(slug, v))).webp({ quality: 84 }).toFile(join(OUT, `${slug}-${v}.webp`));
}
console.log(`drew ${slugs.length * 3} images`);
