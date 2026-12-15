/**
 * What each 3D model looks right with: the print size, photo layout and sample text of a real
 * product that uses it (or a sensible default). The dashboard previews a model with these when the
 * product being edited doesn't have a fitting size yet — a mug needs a wide, short print, a phone
 * case a tall one — so the preview never shows a stretched model.
 */
import { MODEL_CHOICES, profileFor, type Model3D, type ProductProfile } from "./product-profiles";
import { products } from "./products";
import type { Product } from "./types";

export interface ModelReference {
  w: number;
  h: number;
  slots?: Product["personalisation"]["photoSlots"];
  /** sample text on the design (name slips) */
  template?: { background?: string; decor?: "slip"; texts?: ProductProfile["startTexts"] };
  /** phone cases: a phone model id */
  phone?: string;
}

/** print sizes (inches) for models no built-in product uses yet */
const DEFAULTS: Record<string, [number, number]> = {
  mug: [8, 3.2],
  bottle: [8, 6],
  phone: [2.95, 6.2],
  cushion: [14, 14],
  "cushion|neck": [12, 5],
  coaster: [4, 4],
  magnet: [3, 3],
  "magnet|tile": [8, 8],
  "magnet|badge": [2.2, 2.2],
  "magnet|grip": [1.6, 1.6],
  mousepad: [9, 7.5],
  book: [8, 10],
  "book|notebook": [5.8, 8.3],
  paper: [8.3, 11.7],
  "paper|cards": [3.5, 2],
  "paper|envelope": [9, 4],
  "paper|stickers": [3, 3],
  "paper|pad": [5.8, 8.3],
  puzzle: [12, 9],
  tshirt: [10, 12],
  lamp: [6, 6],
  "lamp|illusion": [6, 8],
  ornament: [3.5, 3.5],
  tag: [2.5, 4],
  "tag|charm": [2.5, 3],
  fabric: [40, 30],
  "fabric|sunshade": [20, 14],
  penstand: [10, 4],
  box: [5, 3],
  "box|tiffin": [7, 5],
  "box|earbuds": [2.4, 2.2],
  "box|holder": [4, 4],
};

let cache: Map<string, ModelReference> | null = null;

function build() {
  const map = new Map<string, ModelReference>();
  for (const c of MODEL_CHOICES) {
    const key = `${c.id}|${c.look ?? ""}`;
    const user = products.find((p) => {
      const pr = profileFor(p);
      return pr.views.includes("3d") && pr.model3d === c.id && (!c.look || !pr.look || pr.look === c.look);
    });
    const size = user?.sizes.find((s) => s.widthIn > 0 && s.heightIn > 0);
    if (user && size) {
      const pr = profileFor(user);
      map.set(key, {
        w: size.widthIn,
        h: size.heightIn,
        slots: user.personalisation.photoSlots,
        template: pr.startTexts ? { background: pr.startBackground, decor: pr.startDecor, texts: pr.startTexts } : undefined,
        phone: c.id === "phone" ? size.id : undefined,
      });
    } else {
      const [w, h] = DEFAULTS[key] ?? DEFAULTS[c.id] ?? [6, 6];
      map.set(key, { w, h });
    }
  }
  return map;
}

export function modelReference(model: Model3D | undefined, look?: string): ModelReference | undefined {
  if (!model) return undefined;
  cache ??= build();
  return cache.get(`${model}|${look ?? ""}`) ?? cache.get(`${model}|`) ?? [...cache.entries()].find(([k]) => k.startsWith(`${model}|`))?.[1];
}

/** does this print size suit the model? (aspect within about 35% of the reference's) */
export function sizeFits(ref: ModelReference, w: number, h: number) {
  if (!(w > 0 && h > 0)) return false;
  return Math.abs(Math.log(w / h / (ref.w / ref.h))) < Math.log(1.35);
}
