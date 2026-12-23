import type { PhotoSlot, PrintShape } from "@/data/types";
import { calendarBandHeight, calendarShape, titleBandHeight } from "./layouts";
import { drawBlurFill, drawMessageArt, startMessage } from "./panel-mug";
import { slotFilter, type DesignCalendar, type DesignState, type DesignTitle, type EditorPhoto, type PrintSpec, type SlotState } from "./types";

/* ───────────── geometry ───────────── */

/** Width/height of the print area in inches, taking shape and orientation into account. */
export function printDims(spec: PrintSpec, landscape: boolean, square = false) {
  let w = spec.widthIn;
  let h = spec.heightIn;
  if (spec.shape !== "rectangle" || square) w = h = Math.min(w, h);
  // `landscape` flips the size's natural orientation (rectangles only)
  if (landscape && spec.shape === "rectangle" && !square) [w, h] = [h, w];
  return { w, h };
}

export function shapePath(ctx: CanvasRenderingContext2D, shape: PrintShape, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  if (shape === "circle") {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === "heart") {
    const cx = x + w / 2;
    const top = y + h * 0.28;
    ctx.moveTo(cx, y + h);
    ctx.bezierCurveTo(x + w * 0.1, y + h * 0.72, x - w * 0.02, y + h * 0.38, x + w * 0.12, y + h * 0.16);
    ctx.bezierCurveTo(x + w * 0.26, y - h * 0.02, x + w * 0.46, y + h * 0.04, cx, top);
    ctx.bezierCurveTo(x + w * 0.54, y + h * 0.04, x + w * 0.74, y - h * 0.02, x + w * 0.88, y + h * 0.16);
    ctx.bezierCurveTo(x + w * 1.02, y + h * 0.38, x + w * 0.9, y + h * 0.72, cx, y + h);
    ctx.closePath();
  } else {
    ctx.rect(x, y, w, h);
  }
}

export function slotRect(slot: PhotoSlot, W: number, H: number) {
  return { x: slot.x * W, y: slot.y * H, w: slot.w * W, h: slot.h * H };
}

/** Effective print resolution of a photo in a slot (pixels per inch). */
export function slotDpi(photo: EditorPhoto | undefined, slot: PhotoSlot, state: SlotState, printW: number, printH: number) {
  if (!photo) return undefined;
  const slotWIn = slot.w * printW;
  const slotHIn = slot.h * printH;
  // scale (slot inches per source px) needed to just cover the slot
  const cover = (state.fit ? Math.min : Math.max)(slotWIn / photo.width, slotHIn / photo.height);
  return Math.round(1 / (cover * state.zoom));
}

export type Quality = "good" | "ok" | "low";
export const qualityOf = (dpi?: number): Quality | undefined =>
  dpi === undefined ? undefined : dpi >= 150 ? "good" : dpi >= 100 ? "ok" : "low";

/* ───────────── design rendering ───────────── */

export interface FontInfo {
  id: string;
  label: string;
  family: string; // CSS font-family string usable by canvas
  weight: number;
  style?: "italic";
}

/** canvas font string for a font at a pixel size */
export const fontStr = (f: FontInfo, px: number) => `${f.style ?? ""} ${f.weight} ${px}px ${f.family}`.trim();

export interface RenderOptions {
  guides?: boolean;
  activeSlot?: number;
  activeText?: string;
  fonts: FontInfo[];
  background?: string;
  /** shown in empty photo spaces (sample photos before the shopper adds their own) */
  samples?: HTMLImageElement[];
  /** each sample fills only its own space (the product's own photos): spaces past them stay empty */
  samplesInOrder?: boolean;
}

/**
 * A photo not adjusted yet that's taller than its space shows its top part (heads, not feet): the
 * extra downward offset, as a fraction of the space's height (0 once the customer has adjusted it).
 */
export function autoOffsetY(photo: { width: number; height: number }, st: { auto?: boolean; fit?: boolean; offsetY: number; zoom: number; rotation: number }, r: { w: number; h: number }) {
  if (!st.auto || st.fit || st.offsetY !== 0 || st.rotation % 180 !== 0) return 0;
  const cover = Math.max(r.w / photo.width, r.h / photo.height) * st.zoom;
  const spare = photo.height * cover - r.h;
  return spare > 0 ? (spare / 2 / r.h) * 0.65 : 0;
}

/** perceived brightness 0–255 of a #rrggbb colour */
function brightness(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 255;
  const n = parseInt(m[1], 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}

/** title + optional second line, centred in its band; shrinks to fit the width */
function drawTitle(ctx: CanvasRenderingContext2D, title: DesignTitle, W: number, H: number, bg: string, fonts: FontInfo[]) {
  const band = titleBandHeight(title) * H;
  if (!band) return;
  const f = fonts.find((x) => x.id === title.fontId) ?? fonts[0];
  const top = title.place === "top" ? 0 : H - band;
  const ink = brightness(bg) > 150 ? "#1d3557" : "#ffffff";
  const hasSub = !!title.sub.trim();
  const fit = (text: string, px: number, font: (px: number) => string) => {
    ctx.font = font(px);
    const w = ctx.measureText(text).width;
    return w > W * 0.88 ? px * ((W * 0.88) / w) : px;
  };
  ctx.save();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tPx = fit(title.text, band * (hasSub ? 0.4 : 0.52), (px) => fontStr(f, px));
  ctx.font = fontStr(f, tPx);
  ctx.fillText(title.text, W / 2, top + band * (hasSub ? 0.4 : 0.52));
  if (hasSub) {
    ctx.globalAlpha = 0.78;
    const sPx = fit(title.sub, band * 0.17, (px) => `600 ${px}px system-ui, sans-serif`);
    ctx.font = `600 ${sPx}px system-ui, sans-serif`;
    ctx.fillText(title.sub.toUpperCase().split("").join(String.fromCharCode(8202)), W / 2, top + band * 0.76);
  }
  ctx.restore();
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const spaced = (s: string) => s.split("").join(String.fromCharCode(8202));

export const monthLabel = (m: number) => MONTH_NAMES[((m % 12) + 12) % 12];

function heartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  // s = the heart's width; drawn around (cx, cy)
  const h = s * 0.92;
  const top = cy - h * 0.42;
  ctx.beginPath();
  ctx.moveTo(cx, cy + h * 0.5);
  ctx.bezierCurveTo(cx - s * 0.62, cy + h * 0.02, cx - s * 0.52, top - h * 0.36, cx, top + h * 0.12);
  ctx.bezierCurveTo(cx + s * 0.52, top - h * 0.36, cx + s * 0.62, cy + h * 0.02, cx, cy + h * 0.5);
  ctx.closePath();
}

/**
 * A month calendar in its band: the month and year, weekday names and the dates, with the marked
 * day inside a heart. Landscape prints put the month beside the grid. `offset` = room taken at the
 * same edge by the title (the title sits at the edge, the calendar next to the photos).
 */
function drawCalendar(ctx: CanvasRenderingContext2D, cal: DesignCalendar, W: number, H: number, bg: string, font: FontInfo, offset: number) {
  const bh = calendarBandHeight(cal, W / H) * H;
  if (!bh) return;
  const y0 = cal.place === "top" ? offset : H - offset - bh;
  const ink = brightness(bg) > 150 ? "#1d3557" : "#ffffff";
  const accent = "#e63946";
  const side = W / H > 1.15;
  const padX = W * 0.06;
  const padY = bh * 0.05;
  const month = monthLabel(cal.month);
  const fitPx = (text: string, px: number, maxW: number, f: (px: number) => string) => {
    ctx.font = f(px);
    const w = ctx.measureText(text).width;
    return w > maxW ? px * (maxW / w) : px;
  };
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  let gx: number, gy: number, gw: number, gh: number;
  if (side) {
    const lw = W * 0.28;
    const cx = padX + lw / 2;
    const mPx = fitPx(month, bh * 0.24, lw * 0.92, (px) => fontStr(font, px));
    ctx.font = fontStr(font, mPx);
    ctx.fillText(month, cx, y0 + bh * 0.42);
    ctx.globalAlpha = 0.72;
    ctx.font = `600 ${bh * 0.09}px system-ui, sans-serif`;
    ctx.fillText(spaced(String(cal.year)), cx, y0 + bh * 0.66);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(padX + lw + W * 0.02, y0 + bh * 0.18, Math.max(1, W * 0.0015), bh * 0.64);
    ctx.globalAlpha = 1;
    gx = padX + lw + W * 0.04;
    gw = W - padX - gx;
    gy = y0 + padY;
    gh = bh - 2 * padY;
  } else {
    const hh = bh * 0.2;
    const head = `${month} ${cal.year}`;
    const mPx = fitPx(head, hh * 0.78, W * 0.8, (px) => fontStr(font, px));
    ctx.font = fontStr(font, mPx);
    ctx.fillText(head, W / 2, y0 + padY + hh / 2);
    gx = padX;
    gw = W - 2 * padX;
    gy = y0 + padY + hh;
    gh = bh - 2 * padY - hh;
  }

  const first = new Date(cal.year, cal.month, 1).getDay();
  const days = new Date(cal.year, cal.month + 1, 0).getDate();
  const rows = Math.ceil((first + days) / 7) + 1;
  const rowH = gh / Math.max(rows, 6);
  const colW = gw / 7;
  const top = gy + (gh - rows * rowH) / 2;
  const px = Math.min(rowH * 0.64, colW * 0.36);
  ctx.font = `700 ${px * 0.72}px system-ui, sans-serif`;
  WEEKDAYS.forEach((d, c) => {
    ctx.fillStyle = c === 0 ? accent : ink;
    ctx.globalAlpha = c === 0 ? 0.9 : 0.6;
    ctx.fillText(spaced(d), gx + colW * (c + 0.5), top + rowH * 0.5);
  });
  ctx.globalAlpha = 1;
  for (let d = 1; d <= days; d++) {
    const i = first + d - 1;
    const c = i % 7;
    const cx = gx + colW * (c + 0.5);
    const cy = top + rowH * (1.5 + Math.floor(i / 7));
    if (d === cal.markDay) {
      ctx.fillStyle = accent;
      heartPath(ctx, cx, cy, Math.min(rowH * 1.05, colW * 0.9));
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${px * 0.82}px system-ui, sans-serif`;
      ctx.fillText(String(d), cx, cy - rowH * 0.04);
    } else {
      ctx.fillStyle = c === 0 ? accent : ink;
      ctx.font = `600 ${px}px system-ui, sans-serif`;
      ctx.fillText(String(d), cx, cy);
    }
  }
  ctx.restore();
}

export function renderDesign(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  spec: PrintSpec,
  design: DesignState,
  photos: Map<string, EditorPhoto>,
  opts: RenderOptions,
) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // clip everything to the product's print shape
  shapePath(ctx, design.shape, 0, 0, W, H);
  ctx.save();
  ctx.clip();
  const bg = design.background ?? opts.background ?? "#ffffff";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  spec.slots.forEach((slot, i) => {
    const r = slotRect(slot, W, H);
    const st = design.slots[i];
    const photo = st?.photoId ? photos.get(st.photoId) : undefined;
    ctx.save();
    ctx.beginPath();
    if (design.decor === "slip") rr(ctx, r.x, r.y, r.w, r.h, Math.min(r.w, r.h) * 0.1);
    else ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (photo && st) {
      const cover = (st.fit ? Math.min : Math.max)(r.w / photo.width, r.h / photo.height) * st.zoom;
      // "Fit" shows the whole photo: its own blurred colours fill the space around it
      if (st.fit) drawBlurFill(ctx, photo.img, r.x, r.y, r.w, r.h);
      ctx.filter = slotFilter(st);
      const autoY = autoOffsetY(photo, st, r);
      ctx.translate(r.x + r.w / 2 + st.offsetX * r.w, r.y + r.h / 2 + (st.offsetY + autoY) * r.h);
      ctx.rotate((st.rotation * Math.PI) / 180);
      ctx.drawImage(photo.img, (-photo.width * cover) / 2, (-photo.height * cover) / 2, photo.width * cover, photo.height * cover);
    } else if (opts.samples?.length && (!opts.samplesInOrder || opts.samples[i])) {
      // sample photo (cover fit) so the shopper sees the design before adding their own
      const img = opts.samplesInOrder ? opts.samples[i] : opts.samples[i % opts.samples.length];
      const cover = Math.max(r.w / img.naturalWidth, r.h / img.naturalHeight);
      ctx.drawImage(img, r.x + (r.w - img.naturalWidth * cover) / 2, r.y + (r.h - img.naturalHeight * cover) / 2, img.naturalWidth * cover, img.naturalHeight * cover);
    } else if (opts.guides) {
      ctx.fillStyle = "#eef2f4";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = "#7b8790";
      ctx.font = `600 ${Math.max(11, Math.min(r.w, r.h) * 0.09)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.slots.length > 1 ? `Photo ${i + 1}` : "Add your photo", r.x + r.w / 2, r.y + r.h / 2);
    }
    ctx.restore();
  });

  if (design.title) drawTitle(ctx, design.title, W, H, bg, opts.fonts);
  if (design.kind === "message") {
    // words only: they fill the print beside the title, kept inside the shape
    const t = design.title;
    const tb = t ? titleBandHeight(t) * H : 0;
    const round = design.shape === "circle" || design.shape === "heart";
    const mx = W * (round ? 0.17 : 0.08);
    const top = (t?.place === "top" ? tb : 0) + H * (round ? 0.16 : 0.06);
    const bottom = (t && t.place !== "top" ? tb : 0) + H * (round ? 0.2 : 0.06);
    drawMessageArt(ctx, { x: mx, y: top, w: W - 2 * mx, h: H - top - bottom }, design.message ?? startMessage());
  }
  if (design.calendar && design.kind !== "message" && calendarShape(design.shape)) {
    const t = design.title;
    const offset = t && t.place === design.calendar.place ? titleBandHeight(t) * H : 0;
    const font = opts.fonts.find((x) => x.id === (t?.fontId ?? "elegant")) ?? opts.fonts[0];
    drawCalendar(ctx, design.calendar, W, H, bg, font, offset);
  }

  // a name slip's printed dashed border
  if (design.decor === "slip") {
    const m = H * 0.04;
    ctx.save();
    ctx.strokeStyle = "rgba(29,53,87,0.55)";
    ctx.lineWidth = Math.max(1, H * 0.008);
    ctx.setLineDash([H * 0.03, H * 0.02]);
    rr(ctx, m, m, W - 2 * m, H - 2 * m, H * 0.06);
    ctx.stroke();
    ctx.restore();
  }

  // free text layers (older designs)
  for (const t of design.texts) {
    const f = opts.fonts.find((x) => x.id === t.fontId) ?? opts.fonts[0];
    let px = t.size * H;
    ctx.font = fontStr(f, px);
    // left-aligned lines (a name slip's) shrink to stay inside the print's right edge
    if (t.align === "left") {
      const room = W * 0.93 - t.x * W;
      const wide = Math.max(...t.text.split(/\r?\n/).map((l) => ctx.measureText(l).width));
      if (wide > room) {
        px *= room / wide;
        ctx.font = fontStr(f, px);
      }
    }
    ctx.fillStyle = t.color;
    ctx.textAlign = t.align ?? "center";
    ctx.textBaseline = "middle";
    const lines = t.text.split("\n");
    lines.forEach((line, li) => {
      ctx.fillText(line, t.x * W, t.y * H + (li - (lines.length - 1) / 2) * px * 1.15);
    });
  }
  ctx.restore(); // end shape clip

  if (opts.guides) {
    // safe-area guide + slot outlines
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.5;
    spec.slots.forEach((slot, i) => {
      const empty = !design.slots[i]?.photoId;
      if (i !== opts.activeSlot && !(empty && !opts.samples?.length)) return;
      const r = slotRect(slot, W, H);
      ctx.strokeStyle = i === opts.activeSlot ? "#3d7bbf" : "rgba(46,103,165,.35)";
      ctx.lineWidth = i === opts.activeSlot ? 3 : 1.5;
      ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
    });
    if (design.shape !== "rectangle") {
      ctx.strokeStyle = "rgba(46,103,165,.6)";
      ctx.lineWidth = 1.5;
      shapePath(ctx, design.shape, 1, 1, W - 2, H - 2);
      ctx.stroke();
    }
    // active text box
    const t = design.texts.find((x) => x.id === opts.activeText);
    if (t) {
      const b = textBounds(ctx, t, W, H, opts.fonts);
      ctx.strokeStyle = "#f5b041";
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function textBounds(ctx: CanvasRenderingContext2D, t: DesignState["texts"][number], W: number, H: number, fonts: FontInfo[]) {
  const f = fonts.find((x) => x.id === t.fontId) ?? fonts[0];
  const px = t.size * H;
  ctx.save();
  ctx.font = fontStr(f, px);
  const lines = t.text.split("\n");
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width), px);
  ctx.restore();
  const h = px * 1.15 * lines.length;
  return { x: (t.align === "left" ? t.x * W : t.x * W - w / 2) - 6, y: t.y * H - h / 2 - 4, w: w + 12, h: h + 8 };
}

/* ───────────── mockups ───────────── */

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Draws the product around the design. `art` is a canvas holding the rendered design.
 * Returns nothing — draws into ctx (W x H, square).
 */
/** frameColour: the moulding colour for frame mockups (the shopper’s frame choice) */
export function drawMockup(
  ctx: CanvasRenderingContext2D,
  S: number,
  kind: PrintSpec["mockup"],
  art: HTMLCanvasElement,
  shape: PrintShape,
  frameColour = "#5b3b25",
  /** mugs: inside & handle colour, outside colour, and which part of the wrap faces you (0–1) */
  mug?: { tint?: string; body?: string; faceU?: number },
) {
  ctx.save();
  ctx.clearRect(0, 0, S, S);
  const bg = ctx.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, "#f4f1ec");
  bg.addColorStop(1, "#e7e2da");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  const ar = art.width / art.height;
  const fit = (maxW: number, maxH: number) => {
    let w = maxW;
    let h = w / ar;
    if (h > maxH) {
      h = maxH;
      w = h * ar;
    }
    return { w, h };
  };
  const shadow = (blur = S * 0.04, y = S * 0.02, a = 0.28) => {
    ctx.shadowColor = `rgba(0,0,0,${a})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = y;
  };
  const noShadow = () => {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };
  const drawClipped = (x: number, y: number, w: number, h: number) => {
    ctx.save();
    shapePath(ctx, shape, x, y, w, h);
    ctx.clip();
    ctx.drawImage(art, x, y, w, h);
    ctx.restore();
  };

  switch (kind) {
    case "frame": {
      const { w, h } = fit(S * 0.62, S * 0.72);
      const b = S * 0.045;
      const m = S * 0.04;
      const x = (S - w) / 2;
      const y = (S - h) / 2;
      shadow();
      ctx.fillStyle = frameColour;
      if (shape === "circle") {
        ctx.beginPath();
        ctx.ellipse(S / 2, S / 2, w / 2 + b + m, h / 2 + b + m, 0, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(x - b - m, y - b - m, w + 2 * (b + m), h + 2 * (b + m));
      noShadow();
      ctx.fillStyle = "#faf8f4";
      if (shape === "circle") {
        ctx.beginPath();
        ctx.ellipse(S / 2, S / 2, w / 2 + m, h / 2 + m, 0, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(x - m, y - m, w + 2 * m, h + 2 * m);
      drawClipped(x, y, w, h);
      break;
    }
    case "canvas":
    case "acrylic":
    case "plain": {
      const { w, h } = fit(S * 0.74, S * 0.74);
      const x = (S - w) / 2;
      const y = (S - h) / 2;
      ctx.save();
      shadow(S * 0.05, S * 0.025, 0.32);
      shapePath(ctx, shape, x, y, w, h);
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
      noShadow();
      drawClipped(x, y, w, h);
      if (kind === "canvas" && shape === "rectangle") {
        ctx.fillStyle = "rgba(0,0,0,.18)";
        ctx.fillRect(x + w - S * 0.012, y, S * 0.012, h);
      }
      if (kind === "acrylic") {
        ctx.save();
        shapePath(ctx, shape, x, y, w, h);
        ctx.clip();
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, "rgba(255,255,255,.45)");
        g.addColorStop(0.45, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
        if (shape !== "heart") {
          ctx.fillStyle = "#c9c9c9";
          const d = S * 0.022;
          for (const [px, py] of [
            [x + d, y + d],
            [x + w - d, y + d],
            [x + d, y + h - d],
            [x + w - d, y + h - d],
          ])
            if (shape !== "circle") {
              ctx.beginPath();
              ctx.arc(px, py, S * 0.009, 0, Math.PI * 2);
              ctx.fill();
            }
        }
      }
      break;
    }
    case "mug": {
      // a studio product shot: a tall mug (about 1 : 1.27), plenty of space round it, soft light from the
      // left and its shadow falling to the right. The side facing you shows the part of the wrap print
      // centred on mug.faceU, curved round the body (each column sampled on the cylinder).
      const tint = mug?.tint ?? "#ffffff";
      const body = mug?.body ?? "#f7f7f5";
      const faceU = mug?.faceU ?? 0.5;

      // plain studio backdrop: a soft wall meeting a lighter floor
      const wall = ctx.createLinearGradient(0, 0, 0, S);
      wall.addColorStop(0, "#dfe2e1");
      wall.addColorStop(0.62, "#e9eae8");
      wall.addColorStop(0.63, "#eeeeec");
      wall.addColorStop(1, "#f3f3f1");
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, S, S);
      // (the same gradient runs behind the canvas, so a wider box shows no seam at the sides)

      const bw = S * 0.4;
      const bh = bw * 1.27;
      const R = bw / 2;
      const cx = S * 0.54;
      const bottom = S * 0.78;
      const top = bottom - bh;
      const ry = bw * 0.08; // rim ellipse (seen from slightly above)
      const left = cx - R;

      // the shadow falls long to the right, plus a dark contact line under the base
      ctx.save();
      ctx.filter = `blur(${S * 0.018}px)`;
      ctx.fillStyle = "rgba(40,45,45,0.16)";
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.6, bottom + ry * 0.5);
      ctx.lineTo(cx + R, bottom - ry * 0.2);
      ctx.lineTo(cx + R + bw * 0.5, bottom - bh * 0.3);
      ctx.lineTo(cx + R + bw * 0.58, bottom - bh * 0.22);
      ctx.lineTo(cx + R * 0.2, bottom + ry * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.filter = `blur(${S * 0.008}px)`;
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(cx + R * 0.05, bottom + ry * 0.15, R * 0.98, ry * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // chunky D handle on the left
      const hcx = left + bw * 0.04;
      const hcy = top + bh * 0.47;
      const hrx = bw * 0.3;
      const hry = bh * 0.3;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = tint;
      ctx.lineWidth = bw * 0.13;
      ctx.beginPath();
      ctx.ellipse(hcx, hcy, hrx, hry, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      // shade on its inner curve, light on its outer edge
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = bw * 0.04;
      ctx.beginPath();
      ctx.ellipse(hcx, hcy, hrx - bw * 0.045, hry - bw * 0.045, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = bw * 0.025;
      ctx.beginPath();
      ctx.ellipse(hcx, hcy, hrx + bw * 0.035, hry + bw * 0.035, 0, Math.PI * 0.7, Math.PI * 1.25);
      ctx.stroke();
      ctx.restore();

      // body: straight sides, rounded base
      const bodyPath = () => {
        ctx.beginPath();
        ctx.moveTo(left, top);
        ctx.lineTo(left, bottom);
        ctx.ellipse(cx, bottom, R, ry, 0, Math.PI, 0, true);
        ctx.lineTo(left + bw, top);
        ctx.ellipse(cx, top, R, ry, 0, 0, Math.PI, false);
        ctx.closePath();
      };
      ctx.save();
      bodyPath();
      ctx.fillStyle = body;
      ctx.fill();
      ctx.clip();

      // the print band, curved round the front, with a clear margin of glaze above and below
      const printH = bh * 0.8;
      const py = top + (bh - printH) / 2;
      const cols = Math.ceil(bw);
      for (let i = 0; i < cols; i++) {
        const x0 = left + (i / cols) * bw;
        const x1 = left + ((i + 1) / cols) * bw;
        const th = Math.asin(Math.max(-1, Math.min(1, ((x0 + x1) / 2 - cx) / R)));
        // the print covers 80% of the way round
        const u = faceU + th / (2 * Math.PI) / 0.8;
        if (u < 0 || u > 1) continue;
        const du = Math.max(1 / art.width, ((x1 - x0) / R / Math.max(0.12, Math.cos(th)) / (2 * Math.PI)) / 0.8);
        // the band follows the body's ellipse, so it dips a little towards the sides
        const sag = ry * (1 - Math.cos(th)) * 0.9;
        ctx.drawImage(art, u * art.width, 0, Math.max(1, du * art.width), art.height, x0, py + sag, x1 - x0 + 0.6, printH);
      }

      // light from the left: a soft glossy highlight, the right side turning into shade
      const g = ctx.createLinearGradient(left, 0, left + bw, 0);
      g.addColorStop(0, "rgba(0,0,0,0.12)");
      g.addColorStop(0.1, "rgba(255,255,255,0.10)");
      g.addColorStop(0.2, "rgba(255,255,255,0.22)");
      g.addColorStop(0.28, "rgba(255,255,255,0.04)");
      g.addColorStop(0.62, "rgba(0,0,0,0.03)");
      g.addColorStop(0.88, "rgba(0,0,0,0.16)");
      g.addColorStop(1, "rgba(0,0,0,0.3)");
      ctx.fillStyle = g;
      ctx.fillRect(left, top - ry, bw, bh + ry * 2);
      ctx.restore();

      // the opening: a thin glazed lip, then the inside in shade
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, top, R, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, top + ry * 0.1, R * 0.92, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = tint;
      ctx.fill();
      ctx.save();
      ctx.clip();
      const inner = ctx.createLinearGradient(left, 0, left + bw, 0);
      inner.addColorStop(0, "rgba(0,0,0,0.05)");
      inner.addColorStop(0.55, "rgba(0,0,0,0.12)");
      inner.addColorStop(1, "rgba(0,0,0,0.32)");
      ctx.fillStyle = inner;
      ctx.fillRect(left, top - ry, bw, ry * 2);
      ctx.restore();
      ctx.strokeStyle = "rgba(0,0,0,0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, top, R, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case "tshirt": {
      ctx.save();
      shadow(S * 0.03, S * 0.01, 0.18);
      ctx.fillStyle = "#fdfdfd";
      ctx.beginPath();
      const p = (a: number, b: number) => [a * S, b * S] as const;
      ctx.moveTo(...p(0.32, 0.12));
      ctx.quadraticCurveTo(...p(0.5, 0.2), ...p(0.68, 0.12));
      ctx.lineTo(...p(0.9, 0.24));
      ctx.lineTo(...p(0.82, 0.4));
      ctx.lineTo(...p(0.73, 0.36));
      ctx.lineTo(...p(0.73, 0.92));
      ctx.lineTo(...p(0.27, 0.92));
      ctx.lineTo(...p(0.27, 0.36));
      ctx.lineTo(...p(0.18, 0.4));
      ctx.lineTo(...p(0.1, 0.24));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      const { w, h } = fit(S * 0.3, S * 0.36);
      drawClipped((S - w) / 2, S * 0.28, w, h);
      break;
    }
    case "phone": {
      const h = S * 0.84;
      const w = h * 0.49;
      const x = (S - w) / 2;
      const y = (S - h) / 2;
      shadow();
      rr(ctx, x - S * 0.012, y - S * 0.012, w + S * 0.024, h + S * 0.024, S * 0.08);
      ctx.fillStyle = "#1d1d1f";
      ctx.fill();
      noShadow();
      ctx.save();
      rr(ctx, x, y, w, h, S * 0.07);
      ctx.clip();
      const sc = Math.max(w / art.width, h / art.height);
      ctx.drawImage(art, x + (w - art.width * sc) / 2, y + (h - art.height * sc) / 2, art.width * sc, art.height * sc);
      ctx.restore();
      rr(ctx, x + S * 0.025, y + S * 0.025, w * 0.4, w * 0.44, S * 0.04);
      ctx.fillStyle = "rgba(20,20,22,.9)";
      ctx.fill();
      ctx.fillStyle = "#333";
      for (const [cx, cy] of [
        [0.11, 0.1],
        [0.11, 0.22],
        [0.26, 0.16],
      ]) {
        ctx.beginPath();
        ctx.arc(x + S * 0.025 + w * cx * 1.6, y + S * 0.025 + w * cy * 1.6, w * 0.065, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "cushion": {
      const s = S * 0.72;
      const x = (S - s) / 2;
      const y = (S - s) / 2;
      ctx.save();
      shadow(S * 0.05, S * 0.025, 0.25);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(S / 2, y + s * 0.06, x + s, y);
      ctx.quadraticCurveTo(x + s - s * 0.06, S / 2, x + s, y + s);
      ctx.quadraticCurveTo(S / 2, y + s - s * 0.06, x, y + s);
      ctx.quadraticCurveTo(x + s * 0.06, S / 2, x, y);
      ctx.closePath();
      ctx.fillStyle = "#fff";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.clip();
      const { w, h } = fit(s * 0.84, s * 0.84);
      drawClipped((S - w) / 2, (S - h) / 2, w, h);
      const g = ctx.createRadialGradient(S / 2, S / 2, s * 0.1, S / 2, S / 2, s * 0.75);
      g.addColorStop(0, "rgba(255,255,255,.1)");
      g.addColorStop(1, "rgba(0,0,0,.25)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, s, s);
      ctx.restore();
      break;
    }
    case "keychain": {
      ctx.strokeStyle = "#aaa";
      ctx.lineWidth = S * 0.02;
      ctx.beginPath();
      ctx.arc(S / 2, S * 0.14, S * 0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(S / 2, S * 0.2);
      ctx.lineTo(S / 2, S * 0.28);
      ctx.stroke();
      const s = S * 0.56;
      const x = (S - s) / 2;
      const y = S * 0.3;
      ctx.save();
      shadow();
      shapePath(ctx, shape === "rectangle" ? "square" : shape, x - S * 0.015, y - S * 0.015, s + S * 0.03, s + S * 0.03);
      ctx.fillStyle = "#d7d7d7";
      ctx.fill();
      ctx.restore();
      ctx.save();
      shapePath(ctx, shape === "rectangle" ? "square" : shape, x, y, s, s);
      ctx.clip();
      const sc = Math.max(s / art.width, s / art.height);
      ctx.drawImage(art, x + (s - art.width * sc) / 2, y + (s - art.height * sc) / 2, art.width * sc, art.height * sc);
      ctx.restore();
      break;
    }
    case "album": {
      const { w, h } = fit(S * 0.62, S * 0.7);
      const x = (S - w) / 2 + S * 0.02;
      const y = (S - h) / 2;
      shadow();
      ctx.fillStyle = "#2f3e46";
      ctx.fillRect(x - S * 0.06, y - S * 0.03, w + S * 0.09, h + S * 0.06);
      noShadow();
      ctx.fillStyle = "#24313a";
      ctx.fillRect(x - S * 0.06, y - S * 0.03, S * 0.03, h + S * 0.06);
      ctx.drawImage(art, x, y, w, h);
      break;
    }
    case "lamp": {
      const { w, h } = fit(S * 0.46, S * 0.58);
      const x = (S - w) / 2;
      const y = S * 0.1;
      ctx.fillStyle = "#8a5a33";
      rr(ctx, S * 0.25, y + h + S * 0.01, S * 0.5, S * 0.1, S * 0.02);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = "rgba(255,190,90,.8)";
      ctx.shadowBlur = S * 0.08;
      drawClipped(x, y, w, h);
      ctx.restore();
      ctx.save();
      shapePath(ctx, shape, x, y, w, h);
      ctx.clip();
      ctx.fillStyle = "rgba(255,196,110,.28)";
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      break;
    }
    case "card":
    default: {
      const { w, h } = fit(S * 0.7, S * 0.7);
      const x = (S - w) / 2;
      const y = (S - h) / 2;
      ctx.save();
      ctx.translate(S / 2, S / 2);
      ctx.rotate(-0.05);
      ctx.fillStyle = "#fff";
      shadow(S * 0.03, S * 0.012, 0.2);
      ctx.fillRect(-w / 2 + S * 0.03, -h / 2 + S * 0.02, w, h);
      ctx.restore();
      shadow(S * 0.03, S * 0.012, 0.22);
      ctx.fillStyle = "#fff";
      ctx.fillRect(x, y, w, h);
      noShadow();
      drawClipped(x, y, w, h);
    }
  }
  ctx.restore();
}
