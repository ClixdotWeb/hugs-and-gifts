/**
 * Builds the layers used by <EnvelopeReveal /> from the source art in public/pictures
 * (envlp1.png = closed, envlp2.png = opened; both 927×1152 and aligned pixel for pixel).
 *
 * The pink backdrop and baked shadows are removed (the page is white; shadows are drawn in CSS).
 *   closed-body.webp  envlp1 minus its flap            (full canvas)
 *   flap-front.webp   the scalloped flap with the heart (cropped to FLAP box)
 *   flap-back.webp    inside of the flap, mirrored up   (cropped to FLAP box, flipped)
 *   open-back.webp    envlp2 body, printed card painted out so a real HTML card can slide out
 *   pocket.webp       envlp2 front pocket only, with a soft lip shadow
 * Run: node scripts/build-envelope.mjs   — prints the geometry the component uses.
 */
import fs from "node:fs";
import sharp from "sharp";

const SRC = "public/pictures";
const OUT = "public/envelope";
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.unlinkSync(`${OUT}/${f}`);

async function load(file) {
  const { data, info } = await sharp(`${SRC}/${file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, W: info.width, H: info.height };
}
const closed = await load("envlp1.png");
const open = await load("envlp2.png");
const { W, H } = open;

// ---- body rectangle (measured from both images) ----
const BODY = { left: 98, right: 838, bottom: 939, topClosed: 396, topOpen: 398 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** antialiased coverage of the body rectangle */
const rectA = (x, y, top) =>
  clamp01(x - BODY.left + 0.5) * clamp01(BODY.right - x + 0.5) * clamp01(y - top + 0.5) * clamp01(BODY.bottom - y + 0.5);

// ---- flap outline in envlp1: per column, the flap ends where the brightness dips into its own shadow ----
const blurred = await sharp(`${SRC}/envlp1.png`).removeAlpha().blur(1.2).raw().toBuffer();
const Gb = (x, y) => blurred[(y * W + x) * 3 + 1];
const flapEdge = new Float32Array(W).fill(BODY.topClosed);
for (let x = BODY.left; x <= BODY.right; x++) {
  let sum = 0, n = 0, edge = BODY.topClosed;
  for (let y = BODY.topClosed + 4; y < 800; y++) {
    if (x > 414 && x < 512 && y > 596 && y < 694) continue; // the printed heart is part of the flap
    const g = Gb(x, y);
    const mean = n ? sum / n : g;
    if (n > 6 && g < mean - 12) {
      let after = 0;
      for (let k = 4; k < 60; k++) after = Math.max(after, Gb(x, Math.min(H - 1, y + k)));
      if (after < mean - 6) { edge = y; break; } // real edge: never comes back to flap brightness (the heart does)
      continue;
    }
    sum += g; n++;
  }
  flapEdge[x] = edge;
}
// smooth (median 9 removes the odd 1–4px mis-detected column without rounding the scallop cusps much)
const fe = Float32Array.from(flapEdge);
for (let x = BODY.left + 4; x <= BODY.right - 4; x++) {
  const win = [];
  for (let k = -4; k <= 4; k++) win.push(flapEdge[x + k]);
  fe[x] = win.sort((a, b) => a - b)[4];
}
// remove narrow downward spikes (a missed edge); scallop lobes are wide, so real edges never do this
for (let pass = 0; pass < 3; pass++)
  for (let x = BODY.left + 8; x <= BODY.right - 8; x++) {
    const ref = Math.max(fe[x - 8], fe[x + 8]);
    if (fe[x] > ref + 12) fe[x] = (fe[x - 8] + fe[x + 8]) / 2;
  }
const flapA = (x, y) => (x < BODY.left || x > BODY.right ? 0 : clamp01(fe[x] - y - 0.5) * clamp01(y - BODY.topClosed + 0.5) * clamp01(x - BODY.left + 0.5) * clamp01(BODY.right - x + 0.5));
let flapBottom = 0;
for (let x = BODY.left; x <= BODY.right; x++) flapBottom = Math.max(flapBottom, fe[x]);
const FLAP = { left: BODY.left, top: BODY.topClosed, width: BODY.right - BODY.left + 1, height: Math.ceil(flapBottom - BODY.topClosed) + 2 };

function rgbaFrom(src, alphaFn, w = W, h = H, ox = 0, oy = 0) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = x + ox, sy = y + oy;
      const s = (sy * W + sx) * 3, d = (y * w + x) * 4;
      out[d] = src[s]; out[d + 1] = src[s + 1]; out[d + 2] = src[s + 2];
      out[d + 3] = Math.round(alphaFn(sx, sy) * 255);
    }
  return out;
}
const save = (buf, w, h, name) => sharp(buf, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/${name}`);

// closed body (flap removed)
await save(rgbaFrom(closed.data, (x, y) => rectA(x, y, BODY.topClosed) * (1 - flapA(x, y))), W, H, "closed-body.webp");
// flap front (cropped)
await save(rgbaFrom(closed.data, flapA, FLAP.width, FLAP.height, FLAP.left, FLAP.top), FLAP.width, FLAP.height, "flap-front.webp");

// flap back: the flap with the heart painted out, slightly deeper tone, flipped so it points up from the hinge
const noHeart = Buffer.from(closed.data);
for (let y = 590; y < 700; y++) {
  // heart sits around x 420–505; interpolate each row across it
  const xl = 412, xr = 512;
  for (let x = xl + 1; x < xr; x++) {
    const t = (x - xl) / (xr - xl);
    for (let c = 0; c < 3; c++) noHeart[(y * W + x) * 3 + c] = Math.round(noHeart[(y * W + xl) * 3 + c] * (1 - t) + noHeart[(y * W + xr) * 3 + c] * t);
  }
}
const backBuf = rgbaFrom(noHeart, flapA, FLAP.width, FLAP.height, FLAP.left, FLAP.top);
for (let i = 0; i < backBuf.length; i += 4) {
  backBuf[i] = Math.round(backBuf[i] * 0.95);
  backBuf[i + 1] = Math.round(backBuf[i + 1] * 0.9);
  backBuf[i + 2] = Math.round(backBuf[i + 2] * 0.92);
}
await sharp(backBuf, { raw: { width: FLAP.width, height: FLAP.height, channels: 4 } }).flip().webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/flap-back.webp`);

// ---- pocket edge (front pocket of envlp2): two side-flap diagonals meeting a flat rounded tip ----
const softmin = (k, ...v) => -k * Math.log(v.reduce((a, x) => a + Math.exp(-x / k), 0));
const pocketEdge = (x) => Math.max(409, softmin(5, 509 + (x - 238) * 0.975, 616, 507 - (x - 688) * 0.98));

// open back: paint out the printed card (x 234–691, from the hinge down to the pocket edge)
const ob = Buffer.from(open.data);
const px = (x, y, c) => open.data[(y * W + x) * 3 + c];
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 3;
// Synthesise the inside of the envelope: one averaged interior colour (sampled where the inside is
// visible beside the card), a soft shading gradient, and real paper grain borrowed from the front.
const avg = (x0, x1, y0, y1) => {
  const c = [0, 0, 0]; let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { for (let k = 0; k < 3; k++) c[k] += px(x, y, k); n++; }
  return c.map((v) => v / n);
};
const inside = avg(108, 200, 414, 440).map((v, i) => (v + avg(730, 826, 414, 440)[i]) / 2);
const soft = await sharp(`${SRC}/envlp2.png`).removeAlpha().blur(4).raw().toBuffer();
const grain = (x, y) => { const sy = y + 330, i = (sy * W + x) * 3; return (open.data[i + 1] - soft[i + 1]) * 0.8; };
const HINGE_END = 413;
for (let y = BODY.topOpen; y < 660; y++)
  for (let x = BODY.left; x <= BODY.right; x++) {
    if (y >= pocketEdge(x) + 12) continue;
    const i = (y * W + x) * 3;
    if (y < HINGE_END) {
      // keep the fold line: interpolate this row between the real pixels either side of the card
      if (x < 226 || x > 700) continue;
      const t = (x - 226) / (700 - 226);
      for (let c = 0; c < 3; c++) ob[i + c] = Math.round(px(222, y, c) * (1 - t) + px(704, y, c) * t);
      continue;
    }
    const d = Math.min(1, (y - HINGE_END) / 200);
    const shade = 0.95 - 0.08 * d * d * (3 - 2 * d) - 0.03 * Math.abs((x - 468) / 370) ** 2;
    const g = grain(x, y) + noise() * 0.5;
    for (let c = 0; c < 3; c++) ob[i + c] = Math.max(0, Math.min(255, Math.round(inside[c] * shade + g)));
  }
await save(rgbaFrom(ob, (x, y) => rectA(x, y, BODY.topOpen)), W, H, "open-back.webp");

// pocket: only below the pocket edge, inside the body, plus a soft lip shadow over the card
const pk = Buffer.alloc(W * H * 4);
const SHADOW = 16;
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, s = (y * W + x) * 3;
    const r = rectA(x, y, BODY.topOpen);
    if (!r) continue;
    const d = y - pocketEdge(x) + 0.5;
    if (d >= 0) {
      pk[i] = open.data[s]; pk[i + 1] = open.data[s + 1]; pk[i + 2] = open.data[s + 2];
      pk[i + 3] = Math.round(Math.min(1, d) * r * 255);
      // grey card-shadow pixels in the rounded tip: use the painted-out interior instead
      if (x > 330 && x < 600 && y < 640 && open.data[s + 1] - open.data[s] > -22) {
        pk[i] = ob[s]; pk[i + 1] = ob[s + 1]; pk[i + 2] = ob[s + 2];
      }
    } else if (d > -SHADOW && x > 150 && x < 790) {
      const t = (SHADOW + d) / SHADOW;
      pk[i] = 92; pk[i + 1] = 30; pk[i + 2] = 50;
      pk[i + 3] = Math.round(t * t * 0.22 * 255);
    }
  }
await save(pk, W, H, "pocket.webp");

const pct = (v, of) => +((v / of) * 100).toFixed(3);
console.log(
  JSON.stringify({
    canvas: [W, H],
    body: { left: pct(BODY.left, W), right: pct(W - BODY.right - 1, W), top: pct(BODY.topOpen, H), bottom: pct(H - BODY.bottom - 1, H) },
    flap: { left: pct(FLAP.left, W), top: pct(FLAP.top, H), width: pct(FLAP.width, W), height: pct(FLAP.height, H), px: FLAP },
  }),
);
console.log("flap edge samples", [110, 200, 300, 463, 600, 760, 830].map((x) => `${x}:${fe[x].toFixed(0)}`).join(" "));
for (const f of fs.readdirSync(OUT)) console.log(f, (fs.statSync(`${OUT}/${f}`).size / 1024).toFixed(0) + "KB");
