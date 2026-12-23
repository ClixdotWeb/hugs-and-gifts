/**
 * The three-panel mug ("Story Panel Photo Mug"): the wrap print is split into three panels — the
 * left side, the front and the right side — and the customer chooses what goes in each one:
 * a photo, a photo collage, a calendar with their special day marked, or a message / quote.
 * This file holds the design's shape, its starting state and the drawing of the flat print.
 */
import { editorFonts } from "./fonts";
import { fontStr, type FontInfo } from "./render";

export type PanelKind = "photo" | "collage" | "calendar" | "message";

export interface PanelState {
  kind: PanelKind;
  /** photo ids: one for a photo, 2–4 for a collage */
  photos: (string | undefined)[];
  collage: 2 | 3 | 4;
  /** calendar and message: the big script line ("Happy Birthday") */
  heading: string;
  /** calendar: the name under the heading */
  name: string;
  /** message: the words (line breaks kept) */
  message: string;
  /** message: who it's from, printed under it */
  signoff: string;
  /** calendar: 0–11 and the full year */
  month: number;
  year: number;
  /** calendar: the day shown as a heart (0 = none) */
  markDay: number;
  /** message: the font of the words */
  font: string;
  /** how each photo sits in its space (zoom and position), by photo index; empty = the automatic crop */
  crops?: (PhotoCrop | undefined)[];
}

/** a photo's crop in its space: zoom (1 = just fills it), where it sits (0–1 across and down), or the whole photo */
export interface PhotoCrop {
  zoom: number;
  px: number;
  py: number;
  /** show the whole photo, with the space's colour around it */
  fit?: boolean;
}

/** the automatic crop: centred, and for tall photos the top part (so heads aren't cut off) */
export function autoCrop(img: { naturalWidth?: number; naturalHeight?: number; width: number; height: number }): PhotoCrop {
  const tall = (img.naturalHeight || img.height) > (img.naturalWidth || img.width) * 1.1;
  return { zoom: 1, px: 0.5, py: tall ? 0.12 : 0.4 };
}

export interface PanelDesign {
  /** left side, front, right side */
  panels: [PanelState, PanelState, PanelState];
  background: string;
  /** headings, weekend days, the heart and collage gaps */
  accent: string;
  /** rounded photo corners with a white edge (like a printed photo) */
  rounded: boolean;
}

export const PANEL_NAMES = ["Left side", "Front", "Right side"] as const;

export const PANEL_KINDS: { id: PanelKind; label: string; text: string }[] = [
  { id: "photo", label: "Photo", text: "One favourite photo" },
  { id: "collage", label: "Collage", text: "2, 3 or 4 photos together" },
  { id: "calendar", label: "Calendar", text: "A month with your day marked" },
  { id: "message", label: "Message", text: "A quote or your own words" },
];

export const PANEL_ACCENTS = [
  { value: "#D62839", label: "Red" },
  { value: "#E05780", label: "Rose" },
  { value: "#1D3557", label: "Navy" },
  { value: "#3D7BBF", label: "Blue" },
  { value: "#2D6A4F", label: "Green" },
  { value: "#C8963E", label: "Gold" },
  { value: "#7B4BA3", label: "Purple" },
  { value: "#1D2327", label: "Black" },
];

export const PANEL_BACKGROUNDS = [
  { value: "#FFFFFF", label: "White" },
  { value: "#FBF6EE", label: "Cream" },
  { value: "#EAF3FB", label: "Baby blue" },
  { value: "#FCEEF1", label: "Blush" },
  { value: "#EEF5EF", label: "Mint" },
];

/** ready-made words for the message panel, by feeling */
export const PANEL_QUOTES: { group: string; heading: string; message: string }[] = [
  { group: "Birthday", heading: "Happy Birthday", message: "Another year of you —\nthe best gift of all." },
  { group: "Birthday", heading: "Make a Wish", message: "May all your dreams\ncome true today and always." },
  { group: "Love", heading: "Forever Us", message: "Every love story is beautiful,\nbut ours is my favourite." },
  { group: "Love", heading: "You & Me", message: "You are my today\nand all of my tomorrows." },
  { group: "Mom", heading: "Love You Mom", message: "To the world you are a mother,\nto us you are the world." },
  { group: "Dad", heading: "Best Dad Ever", message: "Thank you for always\nbeing my hero." },
  { group: "Friends", heading: "Best Friends", message: "Good friends are like stars —\nalways there, even when unseen." },
  { group: "Anniversary", heading: "Happy Anniversary", message: "Here's to us and\nall our years together." },
  { group: "Coffee", heading: "But First, Coffee", message: "Life happens,\ncoffee helps." },
  { group: "Motivation", heading: "Dream Big", message: "Believe you can\nand you're halfway there." },
];

export const MESSAGE_FONTS = ["elegant", "handwritten", "modern", "graceful", "bold", "script"] as const;

export function emptyPanel(kind: PanelKind, now = new Date()): PanelState {
  return {
    kind,
    photos: [],
    collage: 4,
    heading: kind === "message" ? PANEL_QUOTES[0].heading : "Happy Birthday",
    name: "Your Name",
    message: PANEL_QUOTES[0].message,
    signoff: "",
    month: now.getMonth(),
    year: now.getFullYear(),
    markDay: 0,
    font: "elegant",
  };
}

/** like the reference: a photo on the left, a birthday calendar on the front, a collage on the right */
export function startPanelDesign(now = new Date()): PanelDesign {
  return {
    panels: [emptyPanel("photo", now), emptyPanel("calendar", now), { ...emptyPanel("collage", now), collage: 4 }],
    background: "#FFFFFF",
    accent: "#D62839",
    rounded: true,
  };
}

/** how many photos a panel holds */
export const photoCountOf = (p: PanelState) => (p.kind === "photo" ? 1 : p.kind === "collage" ? p.collage : 0);

/* ───────────── drawing ───────────── */

const font = (id: string): FontInfo => editorFonts.find((f) => f.id === id) ?? editorFonts[0];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const monthName = (m: number) => MONTHS[m];

/** where each panel sits on the print, in pixels */
export function panelRects(W: number, H: number) {
  const m = H * 0.05;
  const pw = (W - 4 * m) / 3;
  const ph = H - 2 * m;
  return [0, 1, 2].map((i) => ({ x: m + i * (pw + m), y: m, w: pw, h: ph }));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.bezierCurveTo(cx - s * 0.62, cy, cx - s * 0.5, cy - s * 0.5, cx, cy - s * 0.2);
  ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.5, cx + s * 0.62, cy, cx, cy + s * 0.42);
  ctx.fill();
  // a soft highlight so it reads like the glossy heart in printed designs
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.2, cy - s * 0.18, s * 0.09, s * 0.05, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** the biggest font size (up to max) at which the text fits the width */
function fitPx(ctx: CanvasRenderingContext2D, text: string, f: FontInfo, maxPx: number, width: number) {
  let px = maxPx;
  ctx.font = fontStr(f, px);
  const w = ctx.measureText(text).width;
  if (w > width) px = Math.max(6, Math.floor((px * width) / w));
  return px;
}

/** words wrapped to the width, keeping the customer's own line breaks */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

type AnyImg = CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width: number; height: number };
const blurCache = new WeakMap<object, HTMLCanvasElement>();

/**
 * Fills a box with a soft, blurred, slightly dimmed copy of the photo (cover-cropped), so a photo
 * shown whole sits on its own colours instead of white bars. The blur comes from scaling the photo
 * down to a few pixels and back up, so it works in every browser.
 */
export function drawBlurFill(ctx: CanvasRenderingContext2D, img: AnyImg, x: number, y: number, w: number, h: number) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  let small = blurCache.get(img as object);
  if (!small) {
    small = document.createElement("canvas");
    small.width = 24;
    small.height = Math.max(1, Math.round((24 * ih) / iw));
    const sx = small.getContext("2d")!;
    sx.imageSmoothingQuality = "high";
    sx.drawImage(img, 0, 0, small.width, small.height);
    blurCache.set(img as object, small);
  }
  const s = Math.max(w / iw, h / ih) * 1.08;
  const dw = iw * s;
  const dh = ih * s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** draws a photo into a space using its crop (zoom and position), or the whole photo when it's set to fit */
export function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width: number; height: number }, x: number, y: number, w: number, h: number, crop?: PhotoCrop) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const c = crop ?? autoCrop(img);
  const s = (c.fit ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih)) * (c.fit ? 1 : Math.max(1, c.zoom));
  const dw = iw * s;
  const dh = ih * s;
  // px / py choose which part shows when the photo is bigger than its space (centred when it's smaller)
  const ox = dw > w ? (w - dw) * c.px : (w - dw) / 2;
  const oy = dh > h ? (h - dh) * c.py : (h - dh) / 2;
  // the whole photo: its own blurred colours fill the space around it (no white bars)
  if (c.fit) drawBlurFill(ctx, img, x, y, w, h);
  ctx.drawImage(img, x + ox, y + oy, dw, dh);
}

/** the shape (width ÷ height) of a photo's space on the mug, for the adjust preview */
export function slotAspect(p: PanelState, k: number, artAspect: number) {
  const W = 1000;
  const R = panelRects(W, W / artAspect)[0];
  if (p.kind !== "collage") return R.w / R.h;
  const cells = p.collage === 2 ? [[1, 0.5], [1, 0.5]] : p.collage === 3 ? [[1, 0.5], [0.5, 0.5], [0.5, 0.5]] : [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]];
  const [cw, ch] = cells[k] ?? [1, 1];
  return (cw * R.w) / (ch * R.h);
}

type Img = HTMLImageElement | undefined;

function photoBox(ctx: CanvasRenderingContext2D, d: PanelDesign, x: number, y: number, w: number, h: number, H: number, img: Img, empty: string, crop?: PhotoCrop) {
  const r = d.rounded ? Math.min(w, h) * 0.07 : 0;
  const edge = d.rounded ? H * 0.012 : 0;
  ctx.save();
  if (d.rounded) {
    // a white printed-photo edge with a soft shadow
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = H * 0.025;
    ctx.shadowOffsetY = H * 0.006;
    ctx.fillStyle = "#fff";
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.shadowColor = "transparent";
  }
  roundRect(ctx, x + edge, y + edge, w - 2 * edge, h - 2 * edge, Math.max(0, r - edge));
  ctx.clip();
  if (img) {
    drawCover(ctx, img, x + edge, y + edge, w - 2 * edge, h - 2 * edge, crop);
  } else {
    ctx.fillStyle = empty;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function drawCollage(ctx: CanvasRenderingContext2D, d: PanelDesign, p: PanelState, R: { x: number; y: number; w: number; h: number }, H: number, imgs: Img[]) {
  const r = d.rounded ? Math.min(R.w, R.h) * 0.07 : 0;
  const edge = d.rounded ? H * 0.012 : 0;
  ctx.save();
  if (d.rounded) {
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = H * 0.025;
    ctx.shadowOffsetY = H * 0.006;
  }
  // the collage sits on a soft tint of the accent colour
  ctx.fillStyle = "#fff";
  roundRect(ctx, R.x, R.y, R.w, R.h, r);
  ctx.fill();
  ctx.shadowColor = "transparent";
  const x0 = R.x + edge;
  const y0 = R.y + edge;
  const w0 = R.w - 2 * edge;
  const h0 = R.h - 2 * edge;
  roundRect(ctx, x0, y0, w0, h0, Math.max(0, r - edge));
  ctx.clip();
  ctx.fillStyle = tint(d.accent, 0.22);
  ctx.fillRect(x0, y0, w0, h0);
  const g = H * 0.014;
  const cells =
    p.collage === 2
      ? [
          [0, 0, 1, 0.5],
          [0, 0.5, 1, 0.5],
        ]
      : p.collage === 3
        ? [
            [0, 0, 1, 0.5],
            [0, 0.5, 0.5, 0.5],
            [0.5, 0.5, 0.5, 0.5],
          ]
        : [
            [0, 0, 0.5, 0.5],
            [0.5, 0, 0.5, 0.5],
            [0, 0.5, 0.5, 0.5],
            [0.5, 0.5, 0.5, 0.5],
          ];
  cells.forEach(([cx, cy, cw, ch], i) => {
    // an even gap between the cells and round the edge
    const x = x0 + g + cx * (w0 - g);
    const y = y0 + g + cy * (h0 - g);
    const w = cw * (w0 - g) - g;
    const h = ch * (h0 - g) - g;
    ctx.save();
    roundRect(ctx, x, y, w, h, d.rounded ? H * 0.012 : 0);
    ctx.clip();
    const img = imgs[i];
    if (img) drawCover(ctx, img, x, y, w, h, p.crops?.[i]);
    else {
      ctx.fillStyle = "#E7ECF2";
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  });
  ctx.restore();
}

function drawCalendar(ctx: CanvasRenderingContext2D, d: PanelDesign, p: PanelState, R: { x: number; y: number; w: number; h: number }) {
  const cx = R.x + R.w / 2;
  const ink = "#1D2327";
  let y = R.y + R.h * 0.04;
  const blocks: { draw: (top: number) => void; h: number }[] = [];
  const script = font("script");
  const modern = font("modern");
  const elegant = font("elegant");
  if (p.heading.trim()) {
    const px = fitPx(ctx, p.heading, script, R.h * 0.12, R.w * 0.96);
    blocks.push({
      h: px * 1.35,
      draw: (top) => {
        ctx.font = fontStr(script, px);
        ctx.fillStyle = d.accent;
        ctx.fillText(p.heading, cx, top + px * 0.68);
      },
    });
  }
  if (p.name.trim()) {
    const px = fitPx(ctx, p.name, modern, R.h * 0.075, R.w * 0.8);
    blocks.push({
      h: px * 1.4,
      draw: (top) => {
        ctx.font = fontStr(modern, px);
        ctx.fillStyle = ink;
        const tw = ctx.measureText(p.name).width;
        const withHeart = p.markDay > 0;
        ctx.fillText(p.name, cx - (withHeart ? px * 0.45 : 0), top + px * 0.7);
        if (withHeart) heart(ctx, cx + tw / 2 + px * 0.25, top + px * 0.68, px * 1.05, d.accent);
      },
    });
  }
  const top0 = y;
  const headerH = blocks.reduce((n, b) => n + b.h, 0);
  // the month grid fills what's left
  const gridTop = top0 + headerH + R.h * 0.015;
  const gridH = R.y + R.h - gridTop - R.h * 0.02;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const b of blocks) {
    b.draw(y);
    y += b.h;
  }
  const first = new Date(p.year, p.month, 1).getDay();
  const days = new Date(p.year, p.month + 1, 0).getDate();
  const rows = Math.ceil((first + days) / 7);
  const titleH = gridH * 0.17;
  const headH = gridH * 0.13;
  const rowH = (gridH - titleH - headH) / rows;
  const colW = (R.w * 0.96) / 7;
  const left = R.x + R.w * 0.02;
  const mPx = Math.min(titleH * 0.75, R.h * 0.075);
  ctx.font = fontStr(elegant, mPx);
  ctx.fillStyle = ink;
  ctx.fillText(`${MONTHS[p.month]} ${p.year}`, cx, gridTop + titleH * 0.5);
  const dPx = Math.min(headH * 0.62, colW * 0.42);
  ctx.font = `600 ${dPx}px ${modern.family}`;
  DAYS.forEach((dn, i) => {
    ctx.fillStyle = i === 0 || i === 6 ? d.accent : ink;
    ctx.fillText(dn, left + colW * (i + 0.5), gridTop + titleH + headH * 0.45);
  });
  ctx.strokeStyle = "rgba(29,35,39,0.55)";
  ctx.lineWidth = Math.max(1, R.h * 0.004);
  ctx.beginPath();
  ctx.moveTo(left, gridTop + titleH + headH * 0.92);
  ctx.lineTo(left + colW * 7, gridTop + titleH + headH * 0.92);
  ctx.stroke();
  const nPx = Math.min(rowH * 0.5, colW * 0.42);
  ctx.font = `500 ${nPx}px ${modern.family}`;
  for (let day = 1; day <= days; day++) {
    const k = first + day - 1;
    const col = k % 7;
    const row = Math.floor(k / 7);
    const x = left + colW * (col + 0.5);
    const yy = gridTop + titleH + headH + rowH * (row + 0.55);
    if (day === p.markDay) heart(ctx, x, yy, Math.min(rowH, colW) * 0.95, d.accent);
    else {
      ctx.fillStyle = col === 0 || col === 6 ? d.accent : ink;
      ctx.fillText(String(day), x, yy);
    }
  }
}

function drawMessage(ctx: CanvasRenderingContext2D, d: PanelDesign, p: PanelState, R: { x: number; y: number; w: number; h: number }) {
  const cx = R.x + R.w / 2;
  const ink = "#1D2327";
  const script = font("script");
  const body = font(p.font);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // with no heading, a soft quote mark opens the words
  if (!p.heading.trim()) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = d.accent;
    ctx.font = fontStr(font("elegant"), R.h * 0.32);
    ctx.fillText("“", cx, R.y + R.h * 0.2);
    ctx.restore();
  }

  const headPx = p.heading.trim() ? fitPx(ctx, p.heading, script, R.h * 0.12, R.w * 0.95) : 0;
  const signPx = p.signoff.trim() ? Math.min(R.h * 0.055, fitPx(ctx, `— ${p.signoff}`, font("handwritten"), R.h * 0.07, R.w * 0.9)) : 0;
  // the words: as large as fits in the room left
  const room = R.h * 0.92 - headPx * 1.6 - signPx * 1.8;
  let px = R.h * 0.072;
  let lines: string[] = [];
  for (; px > Math.max(3, R.h * 0.018); px *= 0.94) {
    ctx.font = fontStr(body, px);
    lines = wrap(ctx, p.message || " ", R.w * 0.9);
    // shrink a little further rather than break the customer's own lines mid-way
    const ownLines = (p.message || " ").split(/\r?\n/).length;
    if (lines.length * px * 1.3 <= room && (lines.length <= ownLines || px < R.h * 0.042)) break;
  }
  const total = headPx * 1.6 + lines.length * px * 1.3 + signPx * 1.8;
  let y = R.y + (R.h - total) / 2;
  if (headPx) {
    ctx.font = fontStr(script, headPx);
    ctx.fillStyle = d.accent;
    ctx.fillText(p.heading, cx, y + headPx * 0.75);
    y += headPx * 1.6;
  }
  ctx.font = fontStr(body, px);
  ctx.fillStyle = ink;
  for (const l of lines) {
    ctx.fillText(l, cx, y + px * 0.65);
    y += px * 1.3;
  }
  if (signPx) {
    ctx.font = fontStr(font("handwritten"), signPx);
    ctx.fillStyle = d.accent;
    ctx.fillText(`— ${p.signoff}`, cx, y + signPx * 1.1);
  }
}

/** a colour mixed toward white (amount 0–1 of the colour kept) */
export function tint(hex: string, keep: number) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c * keep + 255 * (1 - keep));
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

/**
 * Draws the flat wrap print. `photo(id)` gives a customer photo; `sample(i)` a sample photo for
 * empty spaces (left out = empty spaces stay as soft grey boxes, as printed).
 */
export function renderPanelArt(canvas: HTMLCanvasElement, W: number, aspect: number, d: PanelDesign, photo: (id: string) => Img, sample?: (i: number) => Img, active?: number) {
  const H = Math.round(W / aspect);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = d.background;
  ctx.fillRect(0, 0, W, H);
  let n = 0;
  panelRects(W, H).forEach((R, i) => {
    const p = d.panels[i];
    const imgs = Array.from({ length: photoCountOf(p) }, (_, k) => {
      const id = p.photos[k];
      const s = n++;
      return id ? photo(id) : sample?.(s);
    });
    if (p.kind === "photo") photoBox(ctx, d, R.x, R.y, R.w, R.h, H, imgs[0], "#E7ECF2", p.crops?.[0]);
    else if (p.kind === "collage") drawCollage(ctx, d, p, R, H, imgs);
    else if (p.kind === "calendar") drawCalendar(ctx, d, p, R);
    else drawMessage(ctx, d, p, R);
    if (active === i) {
      // the panel being edited (only on the on-screen preview, never printed)
      ctx.save();
      ctx.strokeStyle = "#3d7bbf";
      ctx.lineWidth = Math.max(2, H * 0.01);
      ctx.setLineDash([H * 0.03, H * 0.02]);
      roundRect(ctx, R.x - H * 0.018, R.y - H * 0.018, R.w + H * 0.036, R.h + H * 0.036, H * 0.04);
      ctx.stroke();
      ctx.restore();
    }
  });
  return canvas;
}

/** "Left side: Photo · Front: Calendar (Dec 2026) · Right side: Collage of 4" for the cart line */
export function panelSummary(d: PanelDesign) {
  return d.panels
    .map((p, i) => {
      const what = p.kind === "photo" ? "Photo" : p.kind === "collage" ? `Collage of ${p.collage}` : p.kind === "calendar" ? `Calendar (${MONTHS[p.month].slice(0, 3)} ${p.year})` : "Message";
      return `${PANEL_NAMES[i]}: ${what}`;
    })
    .join(" · ");
}

/** the sample design for the product page's 3D view (sample photos, fonts loaded first) */
export async function panelSampleArt(aspect: number, srcs: string[]) {
  await Promise.all(editorFonts.map((f) => document.fonts.load(fontStr(f, 40)).catch(() => [])));
  const imgs = await Promise.all(
    srcs.map(
      (src) =>
        new Promise<HTMLImageElement | undefined>((res) => {
          const im = new Image();
          if (/^https?:/.test(src)) im.crossOrigin = "anonymous";
          im.onload = () => res(im);
          im.onerror = () => res(undefined);
          im.src = src;
        }),
    ),
  );
  const d = startPanelDesign();
  d.panels[1] = { ...d.panels[1], name: "Ammu", markDay: 14 };
  return renderPanelArt(document.createElement("canvas"), 1600, aspect, d, () => undefined, (i) => imgs[i % imgs.length]).toDataURL("image/jpeg", 0.9);
}

/* ───────────── the message design on any product ───────────── */

/** words only, as on the mug's message panel: a heading, the words and who they're from */
export interface MessageArt {
  heading: string;
  message: string;
  signoff: string;
  font: string;
  accent: string;
}

export function startMessage(): MessageArt {
  return { heading: PANEL_QUOTES[0].heading, message: PANEL_QUOTES[0].message, signoff: "", font: "elegant", accent: PANEL_ACCENTS[0].value };
}

/** draws a message design into a box of the print (used by every product's designer) */
export function drawMessageArt(ctx: CanvasRenderingContext2D, R: { x: number; y: number; w: number; h: number }, m: MessageArt) {
  const d: PanelDesign = { ...startPanelDesign(), accent: m.accent };
  const p: PanelState = { ...emptyPanel("message"), heading: m.heading, message: m.message, signoff: m.signoff, font: m.font };
  ctx.save();
  drawMessage(ctx, d, p, R);
  ctx.restore();
}
