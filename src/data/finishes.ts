import type { Product, SizeOption } from "./types";

/**
 * Finishes for single-piece wall prints, chosen in the editor's "Size & finish" step.
 * Each finish has its own size list and prices (the product's own sizes are not used for these).
 */

export type FinishId = "acrylic" | "black" | "white" | "canvas" | "floating";
export type FeatureIcon = "diamond" | "layers" | "strip" | "frame" | "hanger" | "stud";

export interface Finish {
  id: FinishId;
  label: string;
  sizes: SizeOption[];
  /** size selected when this finish is chosen */
  defaultSizeId: string;
  features: { icon: FeatureIcon; text: string }[];
  /** depth of the piece in inches (3D model and wall shadow) */
  depthIn: number;
}

const sz = (w: number, h: number, price: number, mrp: number): SizeOption => ({
  id: `${w}x${h}`,
  label: `${w} x ${h} in`,
  widthIn: w,
  heightIn: h,
  price,
  mrp,
});

export const FINISHES: Finish[] = [
  {
    id: "acrylic",
    label: "Acrylic",
    sizes: [sz(8, 12, 599, 1199), sz(10, 14, 799, 1699), sz(12, 17, 1199, 2549), sz(14, 20, 1499, 2799), sz(24, 36, 4999, 9499), sz(36, 48, 11999, 19999)],
    defaultSizeId: "10x14",
    features: [
      { icon: "diamond", text: "Premium clarity" },
      { icon: "layers", text: "3 mm" },
      { icon: "strip", text: "Adhesive strips incl." },
    ],
    depthIn: 0.12,
  },
  {
    id: "black",
    label: "Black",
    sizes: [sz(8, 11, 399, 699), sz(10, 14, 499, 999), sz(14, 20, 699, 1299)],
    defaultSizeId: "10x14",
    features: [
      { icon: "diamond", text: "Glossy lamination" },
      { icon: "frame", text: "Black frame" },
    ],
    depthIn: 1,
  },
  {
    id: "white",
    label: "White",
    sizes: [sz(8, 11, 399, 699), sz(10, 14, 499, 999), sz(14, 20, 699, 1299)],
    defaultSizeId: "10x14",
    features: [
      { icon: "diamond", text: "Glossy lamination" },
      { icon: "frame", text: "White frame" },
    ],
    depthIn: 1,
  },
  {
    id: "canvas",
    label: "Canvas",
    sizes: [sz(8, 12, 699, 899), sz(10, 14, 849, 1049), sz(12, 17, 999, 1199), sz(14, 20, 1149, 1349)],
    defaultSizeId: "10x14",
    features: [
      { icon: "layers", text: "Wood frame" },
      { icon: "layers", text: "MDF back" },
      { icon: "hanger", text: "Hangers" },
    ],
    depthIn: 1.25,
  },
  {
    id: "floating",
    label: "Floating",
    sizes: [sz(8, 12, 699, 1299), sz(10, 14, 899, 1799), sz(12, 17, 1299, 2649)],
    defaultSizeId: "10x14",
    features: [
      { icon: "diamond", text: "Clear border" },
      { icon: "diamond", text: "Floats off wall" },
      { icon: "stud", text: "Studs incl." },
    ],
    depthIn: 1,
  },
];

/** multi-piece sets and the clock keep their own build */
const OWN_BUILD = new Set([
  "photo-wall-clock",
  "stick-on-photo-tiles",
  "triptych-canvas-set",
  "gallery-wall-set-of-5",
  // pieces with their own construction and options (see data/product-profiles.ts)
  "acrylic-photo-wall-clock",
  "acrylic-door-nameplate",
  "royal-monogram-nameplate",
  "acrylic-photo-cutout",
  "extra-large-acrylic-frame",
  "love-letters-photo-wall-art",
  "shaped-acrylic-photo-frame",
  "acrylic-wall-name-plate",
  "hearts-effect-photo-frame",
  "glitter-photo-frame",
  "glossy-photo-frame",
  "matte-photo-frame",
  "aluminium-photo-frame",
]);

/**
 * single-piece wall prints get the finish choice, the wall view and the 3D view. Products added in
 * the dashboard (id not "P001"-style) always sell at their own sizes and prices instead of the shared
 * finish price list, so the designer, the cart and the checkout all charge what the shop owner set.
 */
export const hasFinishes = (p: Pick<Product, "category" | "slug"> & { basedOn?: string; id?: string }) =>
  (p.category === "wall-photo-frames" || p.category === "wall-decoratives") && !OWN_BUILD.has(p.basedOn ?? p.slug) && !(typeof p.id === "string" && !/^Pd{3}$/.test(p.id));

/** the finish a product starts on, matching how it is photographed */
export function defaultFinish(mockup: string): FinishId {
  if (mockup === "acrylic") return "acrylic";
  if (mockup === "canvas") return "canvas";
  return "black";
}

export const getFinish = (id?: string) => FINISHES.find((f) => f.id === id);
