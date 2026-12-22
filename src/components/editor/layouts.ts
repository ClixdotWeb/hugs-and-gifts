import type { PhotoSlot } from "@/data/types";

/**
 * Collage layouts for the editor. A layout is a list of cells in 0–1 coordinates of the photo area
 * (the print area minus border and title band). `frameSlots` then applies the border, the title
 * band and the gaps between photos, giving the final photo slots used for rendering and printing.
 */

export interface Layout {
  id: string;
  name: string;
  cells: PhotoSlot[];
}

const FULL: PhotoSlot = { x: 0, y: 0, w: 1, h: 1 };

/** n cells in rows of `cols`; a shorter last row stretches to fill the width. */
function rowsOf(n: number, cols: number, x = 0, y = 0, w = 1, h = 1): PhotoSlot[] {
  if (n <= 0) return [];
  const rows = Math.ceil(n / cols);
  const out: PhotoSlot[] = [];
  for (let r = 0; r < rows; r++) {
    const k = r < rows - 1 ? cols : n - cols * (rows - 1);
    for (let c = 0; c < k; c++) out.push({ x: x + (c * w) / k, y: y + (r * h) / rows, w: w / k, h: h / rows });
  }
  return out;
}

/** n cells in columns of `rowsPerCol` (used for side stacks). */
function colsOf(n: number, rowsPerCol: number, x = 0, y = 0, w = 1, h = 1): PhotoSlot[] {
  return rowsOf(n, rowsPerCol, y, x, h, w).map((c) => ({ x: c.y, y: c.x, w: c.h, h: c.w }));
}

/** rows following a pattern of photos-per-row, e.g. [1, 2, 1, 2]. */
function pattern(n: number, perRow: number[]): PhotoSlot[] {
  const rows: number[] = [];
  let left = n;
  for (let i = 0; left > 0; i++) {
    const k = Math.min(perRow[i % perRow.length], left);
    rows.push(k);
    left -= k;
  }
  const out: PhotoSlot[] = [];
  rows.forEach((k, r) => {
    for (let c = 0; c < k; c++) out.push({ x: c / k, y: r / rows.length, w: 1 / k, h: 1 / rows.length });
  });
  return out;
}

/**
 * Every layout that suits `n` photos in an area of the given aspect (width / height).
 * `original` (the product's own slots) comes first when it has the same number of photos.
 */
export function layoutsFor(n: number, aspect: number, original?: PhotoSlot[]): Layout[] {
  if (n <= 1) return [{ id: "single", name: "Single", cells: original?.length === 1 ? original : [FULL] }];
  const portrait = aspect < 0.95;
  const gridCols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * aspect))));
  const rest = n - 1;
  const list: Layout[] = [];
  if (original && original.length === n) list.push({ id: "original", name: "Classic", cells: original });
  list.push({ id: "grid", name: "Even Grid", cells: rowsOf(n, gridCols) });
  if (n >= 3)
    list.push({
      id: "corner",
      name: "Corner Star",
      cells: (() => {
        const side = Math.ceil(rest / 2);
        const bottom = rest - side;
        const big = bottom > 0 ? 0.64 : 1;
        return [
          { x: 0, y: 0, w: 0.64, h: big },
          ...colsOf(side, side, 0.64, 0, 0.36, big),
          ...rowsOf(bottom, bottom, 0, big, 1, 1 - big),
        ];
      })(),
    });
  list.push({
    id: "hero-stack",
    name: "Hero + Stack",
    cells: portrait
      ? [{ x: 0, y: 0, w: 1, h: 0.6 }, ...rowsOf(rest, Math.min(rest, 3), 0, 0.6, 1, 0.4)]
      : [{ x: 0, y: 0, w: 0.6, h: 1 }, ...colsOf(rest, Math.min(rest, 3), 0.6, 0, 0.4, 1)],
  });
  if (n >= 3) list.push({ id: "big-moment", name: "Big Moment", cells: [{ x: 0, y: 0, w: 1, h: 0.55 }, ...rowsOf(rest, Math.min(rest, 3), 0, 0.55, 1, 0.45)] });
  if (n >= 3) list.push({ id: "panorama", name: "Panorama Top", cells: [{ x: 0, y: 0, w: 1, h: 0.34 }, ...rowsOf(rest, 2, 0, 0.34, 1, 0.66)] });
  if (n >= 3) list.push({ id: "three-across", name: "Three Across", cells: rowsOf(n, 3) });
  if (n >= 3) list.push({ id: "story", name: "Story Column", cells: pattern(n, [1, 2]) });
  if (n >= 3) list.push({ id: "big-small", name: "Big & Small", cells: pattern(n, [2, 3]).map((c, i, a) => (i < 2 && a.length > 2 ? { ...c, w: i === 0 ? 0.62 : 0.38, x: i === 0 ? 0 : 0.62 } : c)) });
  if (n === 2) list.push({ id: "side", name: "Side by Side", cells: portrait ? rowsOf(2, 1) : rowsOf(2, 2) });

  // drop duplicates (small counts make some layouts identical)
  const seen = new Set<string>();
  return list.filter((l) => {
    const key = l.cells.map((c) => [c.x, c.y, c.w, c.h].map((v) => v.toFixed(3)).join(",")).join("|");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const GAPS = { none: 0, thin: 0.012, wide: 0.03 } as const;
export const BORDERS = { none: 0, slim: 0.03, wide: 0.07 } as const;
export type GapSize = keyof typeof GAPS;
export type BorderSize = keyof typeof BORDERS;

/** Height of the title band as a fraction of the print height (0 when there is no title). */
export function titleBandHeight(title?: { text: string; sub?: string }) {
  if (!title?.text.trim()) return 0;
  return title.sub?.trim() ? 0.16 : 0.115;
}

/** Height of the printed calendar's band as a fraction of the print height (0 when there is none). */
export function calendarBandHeight(cal: { place: "top" | "bottom" } | undefined, aspect: number) {
  if (!cal) return 0;
  // landscape prints put the month beside the grid; tall prints need less of their height
  return aspect > 1.15 ? 0.36 : aspect < 0.85 ? 0.32 : 0.34;
}

/** shapes a calendar can be printed on (a round or heart print would cut it off) */
export const calendarShape = (shape: string) => shape === "rectangle" || shape === "square";

/**
 * Places the layout cells inside the print area: inside the border, beside the title band, with
 * gaps between neighbouring photos (outer edges stay flush with the border). `aspect` = W / H.
 */
export function frameSlots(
  cells: PhotoSlot[],
  aspect: number,
  opts: { gap: GapSize; border: BorderSize; band: number; bandAt: "top" | "bottom"; calendar?: { h: number; at: "top" | "bottom" } },
): PhotoSlot[] {
  // gap and border are measured on the shorter side so they look even in both directions
  const unitX = aspect >= 1 ? 1 / aspect : 1;
  const unitY = aspect >= 1 ? 1 : aspect;
  const bx = BORDERS[opts.border] * unitX;
  const by = BORDERS[opts.border] * unitY;
  const gx = GAPS[opts.gap] * unitX;
  const gy = GAPS[opts.gap] * unitY;
  const cal = opts.calendar;
  const top = by + (opts.bandAt === "top" ? opts.band : 0) + (cal?.at === "top" ? cal.h : 0);
  const bottom = by + (opts.bandAt === "bottom" ? opts.band : 0) + (cal?.at === "bottom" ? cal.h : 0);
  const areaW = 1 - 2 * bx;
  const areaH = 1 - top - bottom;
  const eps = 1e-6;
  return cells.map((c) => {
    let x = bx + c.x * areaW;
    let y = top + c.y * areaH;
    let w = c.w * areaW;
    let h = c.h * areaH;
    if (c.x > eps) {
      x += gx / 2;
      w -= gx / 2;
    }
    if (c.x + c.w < 1 - eps) w -= gx / 2;
    if (c.y > eps) {
      y += gy / 2;
      h -= gy / 2;
    }
    if (c.y + c.h < 1 - eps) h -= gy / 2;
    return { x, y, w: Math.max(0.01, w), h: Math.max(0.01, h) };
  });
}

/** index of the largest cell (where "best photo big" puts the sharpest photo). */
export function largestCell(cells: PhotoSlot[]) {
  let best = 0;
  cells.forEach((c, i) => {
    if (c.w * c.h > cells[best].w * cells[best].h + 1e-6) best = i;
  });
  return best;
}

export const TITLE_SUGGESTIONS: [string, string][] = [
  ["Our first year", ""],
  ["Forever & always", ""],
  ["Home sweet home", ""],
  ["Family", "Where life begins"],
  ["Best friends", "Since day one"],
  ["Happy birthday", ""],
  ["Made with love", ""],
  ["Our little world", ""],
  ["Together", ""],
  ["The best days", ""],
];
