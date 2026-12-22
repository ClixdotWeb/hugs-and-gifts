import { hasFinishes } from "./finishes";
import type { FeatureIcon } from "./finishes";
import type { Product } from "./types";

/**
 * What each kind of product offers in the editor, matched to how the reference store sells it:
 * wall prints get the full studio (layouts, finishes, On a wall, 3D); a mug gets mug colours and a
 * 3D mug; a T-shirt gets colours, sizes and a size chart; a photo book gets pages and paper; small
 * single-photo items (phone cases, keychains, lamps) keep the editor simple. Nothing here is shown
 * to a product it doesn't suit.
 */

export interface OptionChoice {
  id: string;
  label: string;
  /** swatch colour */
  hex?: string;
  /** added to the unit price */
  priceDelta?: number;
}

export interface OptionGroup {
  id: string;
  label: string;
  kind: "swatch" | "chips" | "select";
  choices: OptionChoice[];
  defaultId: string;
  note?: string;
}

export type ViewKind = "wall" | "product" | "3d";
/** the 3D model used for products that aren't wall prints */
export type Model3D =
  | "mug"
  | "acrylic"
  | "canvas"
  | "board"
  | "bottle"
  | "phone"
  | "wallet"
  | "calendar"
  | "desk-calendar"
  | "clock"
  | "keychain"
  | "nameslip"
  | "nameplate"
  | "frame"
  | "gallery"
  | "woodblock"
  | "easel"
  | "cushion"
  | "coaster"
  | "magnet"
  | "mousepad"
  | "book"
  | "paper"
  | "puzzle"
  | "tshirt"
  | "lamp"
  | "ornament"
  | "tag"
  | "fabric"
  | "penstand"
  | "box";

export interface ProductProfile {
  id: "name" | "wall" | "wall-set" | "mug" | "bottle" | "apparel" | "phone" | "cushion" | "keychain" | "book" | "prints" | "stationery" | "lamp" | "desk-acrylic" | "desk-canvas" | "simple";
  /** step 2 title */
  stepTitle: string;
  /** label over the size list */
  sizeTitle: string;
  /** editor tools besides Photos (Text also needs the product to allow text) */
  tools: { layout: boolean; style: boolean };
  /** most photos a single-photo product may take (multi-slot products keep their own range) */
  maxPhotos: number;
  /** how many photo spaces the design opens with (default: the product's own slot count) */
  startPhotos?: number;
  /** text the design opens with, ready to edit (positions are 0–1 of the print) */
  startTexts?: { text: string; fontId: string; color: string; size: number; x: number; y: number; align?: "left"; field?: { label: string; prefix: string; blank: string } }[];
  /** a printed finish around the design (name slips: rounded photo and a dashed border) */
  startDecor?: "slip";
  /** the design's starting background colour */
  startBackground?: string;
  views: ViewKind[];
  model3d?: Model3D;
  /** which build of the 3D model, e.g. "sipper" bottle, "glass" case, "wood" keychain */
  look?: string;
  options: OptionGroup[];
  features: { icon: FeatureIcon; text: string }[];
  sizeChart?: boolean;
  /** shown under the price */
  priceNote?: string;
  /** the three-panel mug: designed panel by panel (photo, collage, calendar or message) in its own designer */
  panels?: boolean;
}

/** soft, light glaze colours (no heavy darks), so the printed photos stay the star */
const MUG_COLOURS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "sky", label: "Sky Blue", hex: "#BFE0F5" },
  { id: "baby-blue", label: "Baby Blue", hex: "#A9C8EC" },
  { id: "blush", label: "Blush Pink", hex: "#F6CFD8" },
  { id: "lavender", label: "Lavender", hex: "#D9CFF1" },
  { id: "mint", label: "Mint", hex: "#C7EBD9" },
  { id: "sage", label: "Sage", hex: "#C9D8BE" },
  { id: "peach", label: "Peach", hex: "#F9D3BC" },
  { id: "butter", label: "Butter Yellow", hex: "#F8EAAE" },
  { id: "cream", label: "Cream", hex: "#F4EBDD" },
  { id: "dove", label: "Dove Grey", hex: "#DCDFE3" },
  { id: "black", label: "Black", hex: "#1E1E1E" },
];

/** the Magic Photo Cup: its sparkle coating while cold */
const SPARKLE_COLOURS: OptionChoice[] = [
  { id: "black", label: "Black Sparkle", hex: "#1B1B1F" },
  { id: "navy", label: "Midnight Sparkle", hex: "#1D2A4A" },
  { id: "wine", label: "Wine Sparkle", hex: "#5A1E2C" },
  { id: "rose", label: "Rose Sparkle", hex: "#C98A9C" },
];

/** colour-change mugs: the coating's colour while cold (the photo shows through as it warms) */
const MAGIC_COLOURS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "blush", label: "Blush Pink", hex: "#F3C6D2" },
  { id: "sky", label: "Sky Blue", hex: "#BBDDF3" },
  { id: "lavender", label: "Lavender", hex: "#D5CAEE" },
  { id: "mint", label: "Mint", hex: "#C3E8D4" },
  { id: "peach", label: "Peach", hex: "#F7CDB4" },
  { id: "dove", label: "Dove Grey", hex: "#D6D9DE" },
  { id: "black", label: "Black", hex: "#1E1E1E" },
];

const TEE_COLOURS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "black", label: "Black", hex: "#151515" },
  { id: "navy", label: "Navy Blue", hex: "#1D2B4F" },
  { id: "royal", label: "Royal Blue", hex: "#2350B8" },
  { id: "aqua", label: "Aqua Blue", hex: "#3FC1D6" },
  { id: "grey-melange", label: "Grey Melange", hex: "#B9BCC0" },
  { id: "red", label: "Red", hex: "#C8202B" },
  { id: "maroon", label: "Mulberry", hex: "#7B2550" },
  { id: "yellow", label: "Sunflower Yellow", hex: "#F5C518" },
  { id: "emerald", label: "Emerald Green", hex: "#118A5C" },
  { id: "military", label: "Military Green", hex: "#4D5B3A" },
  { id: "sand", label: "Desert Sand", hex: "#D9C3A0" },
];

const BOTTLE_COLOURS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#F7F7F5" },
  { id: "silver", label: "Silver", hex: "#C7CBD0" },
  { id: "black", label: "Black", hex: "#1C1C1C" },
  { id: "sky", label: "Sky Blue", hex: "#8DCBF0" },
  { id: "pink", label: "Pink", hex: "#F3A6C4" },
];

const LEATHER_COLOURS: OptionChoice[] = [
  { id: "tan", label: "Tan", hex: "#A8683A" },
  { id: "brown", label: "Dark Brown", hex: "#5A3522" },
  { id: "black", label: "Black", hex: "#1F1D1C" },
];

const CUSHION_BACKS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "red", label: "Red", hex: "#C62632" },
  { id: "black", label: "Black", hex: "#1B1B1B" },
  { id: "pink", label: "Pink", hex: "#F4A3BF" },
  { id: "blue", label: "Blue", hex: "#3473D9" },
];

const BOOK_PAGES: OptionChoice[] = Array.from({ length: 13 }, (_, i) => {
  const pages = 24 + i * 4;
  return { id: `${pages}`, label: `${pages} pages`, priceDelta: (pages - 24) * 30 };
});

const PAPER: OptionGroup = {
  id: "paper",
  label: "Paper",
  kind: "chips",
  defaultId: "premium",
  choices: [
    { id: "premium", label: "Premium photo paper" },
    { id: "matte", label: "Matte art paper", priceDelta: 150 },
  ],
};

const PRINT_FINISH: OptionGroup = {
  id: "surface",
  label: "Surface",
  kind: "chips",
  defaultId: "glossy",
  choices: [
    { id: "glossy", label: "Glossy" },
    { id: "matte", label: "Matte" },
  ],
};

const SIMPLE: Omit<ProductProfile, "id"> = {
  stepTitle: "Review",
  sizeTitle: "Size",
  tools: { layout: false, style: false },
  maxPhotos: 1,
  views: ["product"],
  options: [],
  features: [],
};

/**
 * What a product offers (views, options, 3D model…). The 3D view follows the product's kind
 * unless the dashboard turned it off or picked another model (product.view3d).
 */
export function profileFor(p: Pick<Product, "slug" | "category" | "personalisation"> & { view3d?: Product["view3d"]; type?: string; basedOn?: string; disabledOptions?: string[] }): ProductProfile {
  // a product set up "like" a built-in one works exactly like it (designer, options, 3D build)
  const base = baseProfile(p.basedOn ? { ...p, slug: p.basedOn } : p);
  const pr = p.disabledOptions?.length ? { ...base, options: base.options.filter((g) => !p.disabledOptions!.includes(g.id)) } : base;
  const v = p.view3d;
  if (!v) return pr;
  if (!v.enabled) {
    const views = pr.views.filter((x) => x !== "3d");
    return { ...pr, views: views.length ? views : ["product"], model3d: undefined, look: undefined };
  }
  if (v.model) return { ...pr, views: ["3d", ...pr.views.filter((x) => x !== "3d" && x !== "product")], model3d: v.model as Model3D, look: v.look ?? (v.model === pr.model3d ? pr.look : undefined) };
  if (pr.views.includes("3d") && (pr.model3d || pr.id === "wall")) return pr;
  const guess = suggestModel(p);
  if (guess) return { ...pr, views: ["3d", ...pr.views.filter((x) => x !== "3d" && x !== "product")], model3d: guess.model, look: guess.look };
  return pr.views.includes("3d") ? pr : { ...pr, views: ["3d", ...pr.views] };
}

/** the 3D models the dashboard can choose from, with a friendly name */
export const MODEL_CHOICES: { id: Model3D; look?: string; label: string }[] = [
  { id: "mug", look: "straight", label: "Mug" },
  { id: "mug", look: "belly", label: "Rounded mug" },
  { id: "mug", look: "magic-heart", label: "Magic cup" },
  { id: "mug", look: "panel", label: "Panel mug & coaster" },
  { id: "bottle", look: "flip", label: "Water bottle" },
  { id: "phone", look: "hard", label: "Phone case" },
  { id: "wallet", label: "Wallet" },
  { id: "frame", look: "moulding", label: "Photo frame" },
  { id: "acrylic", label: "Acrylic print" },
  { id: "canvas", label: "Canvas" },
  { id: "calendar", label: "Wall calendar" },
  { id: "desk-calendar", label: "Desk calendar" },
  { id: "clock", look: "wood", label: "Wall clock" },
  { id: "board", look: "mdf", label: "Exam board" },
  { id: "keychain", look: "metal", label: "Keychain" },
  { id: "nameslip", label: "Name slips" },
  { id: "nameplate", label: "Name plate" },
  { id: "gallery", label: "Gallery wall" },
  { id: "woodblock", label: "Wood block" },
  { id: "easel", label: "Mini easel" },
  { id: "cushion", look: "square", label: "Cushion" },
  { id: "cushion", look: "neck", label: "Neck pillow" },
  { id: "coaster", look: "round", label: "Round coasters" },
  { id: "coaster", look: "square", label: "Square coasters" },
  { id: "magnet", look: "flat", label: "Fridge magnet" },
  { id: "magnet", look: "acrylic", label: "Acrylic magnet" },
  { id: "magnet", look: "tile", label: "Photo tile" },
  { id: "magnet", look: "grip", label: "Phone grip" },
  { id: "magnet", look: "badge", label: "Pin badge" },
  { id: "mousepad", label: "Mouse pad" },
  { id: "book", look: "photobook", label: "Photo book" },
  { id: "book", look: "notebook", label: "Notebook" },
  { id: "paper", look: "letterhead", label: "Letterheads" },
  { id: "paper", look: "pad", label: "Pad / bill book" },
  { id: "paper", look: "cards", label: "Visiting cards" },
  { id: "paper", look: "envelope", label: "Envelopes" },
  { id: "paper", look: "stickers", label: "Stickers" },
  { id: "puzzle", label: "Jigsaw puzzle" },
  { id: "tshirt", look: "tee", label: "T-shirt" },
  { id: "tshirt", look: "polo", label: "Polo T-shirt" },
  { id: "lamp", look: "moon", label: "Photo lamp (moon when round)" },
  { id: "lamp", look: "panel", label: "Photo panel lamp" },
  { id: "lamp", look: "illusion", label: "LED acrylic lamp" },
  { id: "ornament", label: "Ornament" },
  { id: "tag", look: "luggage", label: "Luggage tag" },
  { id: "tag", look: "charm", label: "Car hanging charm" },
  { id: "fabric", look: "blanket", label: "Blanket / bedsheet" },
  { id: "fabric", look: "sunshade", label: "Car sun shade" },
  { id: "penstand", label: "Pen stand" },
  { id: "box", look: "tiffin", label: "Tiffin box" },
  { id: "box", look: "hamper", label: "Gift box / hamper" },
  { id: "box", look: "earbuds", label: "Earbuds case" },
  { id: "box", look: "holder", label: "Wall charging holder" },
];

/**
 * The model that looks most like a product that has no automatic 3D view (cushions, coasters,
 * stationery…), from its type and name. Used when 3D is switched on in the dashboard, so the
 * product is never shown as a plain flat board.
 */
export function suggestModel(p: Pick<Product, "slug" | "personalisation"> & { type?: string; category?: string }): { model: Model3D; look?: string } | undefined {
  const t = `${p.type ?? ""} ${p.slug}`.toLowerCase();
  const has = (...words: string[]) => words.some((x) => t.includes(x));
  if (has("neck")) return { model: "cushion", look: "neck" };
  if (has("cushion", "pillow")) return { model: "cushion", look: "square" };
  if (has("coaster")) return { model: "coaster", look: "round" };
  if (has("acrylic") && has("magnet")) return { model: "magnet", look: "acrylic" };
  if (has("magnet")) return { model: "magnet", look: "flat" };
  if (has("tile")) return { model: "magnet", look: "tile" };
  if (has("grip", "popsocket")) return { model: "magnet", look: "grip" };
  if (has("badge", "pin")) return { model: "magnet", look: "badge" };
  if (has("mouse")) return { model: "mousepad" };
  if (has("notebook", "diary", "journal")) return { model: "book", look: "notebook" };
  if (has("photo book", "story", "book-")) return has("bill", "receipt", "voucher") ? { model: "paper", look: "pad" } : { model: "book", look: "photobook" };
  if (has("envelope")) return { model: "paper", look: "envelope" };
  if (has("visiting", "business card")) return { model: "paper", look: "cards" };
  if (has("sticker", "label")) return { model: "paper", look: "stickers" };
  if (has("pad", "bill", "receipt", "voucher")) return { model: "paper", look: "pad" };
  if (has("letterhead", "stationery")) return { model: "paper", look: "letterhead" };
  if (has("puzzle")) return { model: "puzzle" };
  if (has("polo")) return { model: "tshirt", look: "polo" };
  if (has("t-shirt", "tshirt", "tee")) return { model: "tshirt", look: "tee" };
  if (has("moon")) return { model: "lamp", look: "moon" };
  if (has("lamp", "illusion")) return { model: "lamp", look: "illusion" };
  if (has("ornament", "christmas")) return { model: "ornament" };
  if (has("luggage")) return { model: "tag", look: "luggage" };
  if (has("car hanging", "charm", "hanging")) return { model: "tag", look: "charm" };
  if (has("sun shade", "sun-shade", "sunshade")) return { model: "fabric", look: "sunshade" };
  if (has("blanket", "bedsheet", "throw")) return { model: "fabric", look: "blanket" };
  if (has("pen stand", "pen-stand", "organiser")) return { model: "penstand" };
  if (has("tiffin", "lunch")) return { model: "box", look: "tiffin" };
  if (has("earbuds", "airpods")) return { model: "box", look: "earbuds" };
  if (has("charging", "holder")) return { model: "box", look: "holder" };
  if (has("hamper", "kit", "gift box")) return { model: "box", look: "hamper" };
  if (has("canvas")) return { model: "canvas" };
  if (has("frame")) return { model: "frame", look: "moulding" };
  if (has("mug")) return { model: "mug", look: "straight" };
  return undefined;
}

function baseProfile(p: Pick<Product, "slug" | "category" | "personalisation">): ProductProfile {
  const m = p.personalisation.mockup;
  if (p.personalisation.photoSlots.length === 0) return nameProfile(p.slug);
  if (hasFinishes(p)) {
    return { ...SIMPLE, id: "wall", stepTitle: "Size & finish", sizeTitle: "Size in inches", tools: { layout: true, style: true }, maxPhotos: 25, views: ["wall", "3d"], features: [] };
  }
  if (p.category === "wall-photo-frames" || p.category === "wall-decoratives") return wallPieceProfile(p.slug, m, p.personalisation.photoSlots.length);
  switch (m) {
    case "mug":
      if (p.category === "kids-zone" || p.category === "business-needs" || p.slug.includes("sipper")) {
        return {
          ...SIMPLE,
          id: "bottle",
          stepTitle: "Colour & size",
          tools: { layout: false, style: false },
          maxPhotos: 2,
          views: ["3d"],
          model3d: "bottle",
          look: p.slug.includes("sipper") ? "sipper" : p.category === "kids-zone" ? "flip" : "cap",
          options: [{ id: "colour", label: "Bottle colour", kind: "swatch", defaultId: "white", choices: BOTTLE_COLOURS }],
          features: [
            { icon: "layers", text: "Steel, double wall" },
            { icon: "diamond", text: "Dishwasher-safe print" },
          ],
        };
      }
      return {
        ...SIMPLE,
        id: "mug",
        stepTitle: "Colour & size",
        sizeTitle: "Mug size",
        // the Classic White Photo Mug is the rounded belly shape; the colour-change mug is straight;
        // the Story Panel mug is straight, on a marble coaster, designed in three panels
        look: p.slug.includes("story-panel") ? "panel" : p.slug.includes("magic-photo-cup") ? "magic-heart" : p.slug.includes("magic") ? "straight" : "belly",
        ...(p.slug.includes("story-panel") ? { panels: true, stepTitle: "Colour & size" } : {}),
        tools: { layout: true, style: true },
        maxPhotos: 4,
        // one photo for each side of the mug
        startPhotos: 2,
        views: ["3d"],
        model3d: "mug",
        options: p.slug.includes("magic-photo-cup")
          ? [{ id: "colour", label: "Cup colour (before it warms up)", kind: "swatch", defaultId: "black", choices: SPARKLE_COLOURS, note: "Pour in a hot drink and the sparkle melts away to reveal your photos." }]
          : p.slug.includes("magic")
          ? [{ id: "colour", label: "Mug colour (before it warms up)", kind: "swatch", defaultId: "white", choices: MAGIC_COLOURS, note: "Pour in a hot drink and the colour fades to reveal your photos." }]
          : [
              { id: "colour", label: "Mug colour", kind: "swatch", defaultId: "white", choices: MUG_COLOURS },
              {
                id: "style",
                label: "Colour on",
                kind: "chips",
                defaultId: "accent",
                choices: [
                  { id: "accent", label: "Inside & handle" },
                  { id: "full", label: "Whole mug" },
                ],
                note: "Whole mug: the outside is coloured too, around your printed photos.",
              },
            ],
        features: [
          { icon: "layers", text: "Ceramic, gloss finish" },
          // the colour-change coating is hand-wash only
          p.slug.includes("magic") ? { icon: "diamond", text: "Reveals when hot" } : { icon: "diamond", text: "Microwave safe" },
          { icon: "frame", text: "Wrap-around print" },
        ],
      };
    case "tshirt":
      if (p.slug.includes("tote")) {
        return {
          ...SIMPLE,
          id: "apparel",
          stepTitle: "Colour",
          options: [
            {
              id: "colour",
              label: "Bag colour",
              kind: "swatch",
              defaultId: "natural",
              choices: [
                { id: "natural", label: "Natural", hex: "#EFE6D2" },
                { id: "black", label: "Black", hex: "#1B1B1B" },
              ],
            },
          ],
          features: [
            { icon: "layers", text: "Heavy cotton canvas" },
            { icon: "strip", text: "Long handles" },
          ],
        };
      }
      return {
        ...SIMPLE,
        id: "apparel",
        stepTitle: "Colour & size",
        sizeTitle: "Size",
        options: [{ id: "colour", label: "Colour", kind: "swatch", defaultId: "white", choices: TEE_COLOURS }],
        sizeChart: true,
        features: [
          { icon: "layers", text: "100% cotton, 180 GSM" },
          { icon: "diamond", text: "DTG print, wash-safe" },
        ],
      };
    case "phone":
      return {
        ...SIMPLE,
        id: "phone",
        stepTitle: "Phone model",
        sizeTitle: "Your phone",
        views: ["3d"],
        model3d: "phone",
        look: p.slug.includes("glass") ? "glass" : p.slug.includes("leather") ? "leather" : "hard",
        features: [
          { icon: "diamond", text: "Edge-to-edge print" },
          { icon: "layers", text: "Raised camera lip" },
        ],
      };
    case "cushion":
      if (p.slug.includes("cushion")) {
        return {
          ...SIMPLE,
          id: "cushion",
          stepTitle: "Colour & size",
          tools: { layout: true, style: true },
          maxPhotos: 4,
          options: [{ id: "back", label: "Back colour", kind: "swatch", defaultId: "white", choices: CUSHION_BACKS }],
          features: [
            { icon: "layers", text: "Filler included" },
            { icon: "strip", text: "Hidden zip" },
          ],
        };
      }
      return { ...SIMPLE, id: "cushion", stepTitle: "Size", tools: { layout: true, style: true }, maxPhotos: 4 };
    case "keychain":
      if (p.slug.includes("bracelet")) {
        return { ...SIMPLE, id: "keychain", stepTitle: "Options", options: [{ id: "tone", label: "Chain colour", kind: "swatch", defaultId: "silver", choices: METAL_TONES }], features: [{ icon: "diamond", text: "Glass photo charm" }, { icon: "strip", text: "Adjustable chain" }] };
      }
      if (p.slug.includes("badge")) {
        return { ...SIMPLE, id: "keychain", stepTitle: "Size", options: [{ id: "back", label: "Back", kind: "chips", defaultId: "pin", choices: [{ id: "pin", label: "Safety pin" }, { id: "magnet", label: "Magnet", priceDelta: 30 }] }], features: [{ icon: "diamond", text: "Glossy metal" }, { icon: "layers", text: "From 10 pieces" }] };
      }
      if (p.slug.includes("metal")) {
        return { ...SIMPLE, id: "keychain", views: ["3d"], model3d: "keychain", look: "metal", stepTitle: "Finish", options: [{ id: "finish", label: "Finish", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1E1E1E"), sw("silver", "Silver", "linear-gradient(135deg,#F4F6F8,#9AA1A9)"), sw("gold", "Gold", "linear-gradient(135deg,#F6E27A,#C99A2E)")] }], features: [{ icon: "diamond", text: "Laser engraved" }, { icon: "layers", text: "Gift box" }] };
      }
      if (p.slug.includes("ornament")) {
        return { ...SIMPLE, id: "keychain", stepTitle: "Options", options: [{ id: "ribbon", label: "Ribbon", kind: "swatch", defaultId: "red", choices: [sw("red", "Red", "#C62632"), sw("green", "Green", "#1F7A4C"), sw("gold", "Gold", "#D6A93B")] }], features: [{ icon: "diamond", text: "Printed both sides" }, { icon: "strip", text: "Satin ribbon" }] };
      }
      return {
        ...SIMPLE,
        id: "keychain",
        stepTitle: "Options",
        ...(p.slug.includes("keychain")
          ? { views: ["3d"] as ViewKind[], model3d: "keychain" as const, look: p.slug.includes("film") ? "film" : p.slug.includes("wood") ? "wood" : "metal" }
          : {}),
        options: p.slug.includes("keychain")
          ? [
              {
                id: "back",
                label: "Back of the keychain",
                kind: "chips",
                defaultId: "same",
                choices: [
                  { id: "same", label: "Same photo" },
                  { id: "plain", label: "Plain" },
                ],
                note: "Printed on both sides at no extra cost.",
              },
            ]
          : [],
        features: p.slug.includes("keychain")
          ? [
              { icon: "diamond", text: "Printed both sides" },
              { icon: "stud", text: "Steel ring & chain" },
            ]
          : [],
      };
    case "album":
      return {
        ...SIMPLE,
        id: "book",
        stepTitle: "Pages & paper",
        sizeTitle: "Book size",
        tools: { layout: true, style: true },
        maxPhotos: 4,
        options: p.slug.includes("notebook") || p.slug.includes("journal")
          ? []
          : [{ id: "pages", label: "Pages", kind: "select", defaultId: "24", choices: BOOK_PAGES, note: "24 pages included · ₹30 for each extra page" }, PAPER],
        features: [
          { icon: "diamond", text: "Glossy lamination, free" },
          { icon: "layers", text: "Hard cover" },
        ],
      };
    case "card": {
      if (p.slug.includes("wallet")) {
        return {
          ...SIMPLE,
          id: "stationery",
          stepTitle: "Leather",
          views: ["3d"],
          model3d: "wallet",
          options: [{ id: "colour", label: "Leather", kind: "swatch", defaultId: "tan", choices: LEATHER_COLOURS }],
          features: [
            { icon: "layers", text: "Genuine leather" },
            { icon: "diamond", text: "Name engraved free" },
          ],
        };
      }
      const cardModel: Partial<ProductProfile> = p.slug.includes("desk-calendar")
        ? { views: ["3d"], model3d: "desk-calendar" }
        : p.slug.includes("calendar")
          ? { views: ["3d"], model3d: "calendar" }
          : p.slug.includes("name-slip")
            ? {
                views: ["3d"],
                model3d: "nameslip",
                // like a real school name slip: the photo on the left, the name section beside it
                startBackground: "#F2F7FC",
                startDecor: "slip",
                startTexts: [
                  { text: "Your Child's Name", fontId: "elegant", color: "#1D3557", size: 0.115, x: 0.405, y: 0.24, align: "left", field: { label: "Name", prefix: "", blank: "Your Child's Name" } },
                  { text: "Class: __________", fontId: "elegant", color: "#4F6079", size: 0.075, x: 0.405, y: 0.43, align: "left", field: { label: "Class & division", prefix: "Class: ", blank: "__________" } },
                  { text: "Roll No: __________", fontId: "elegant", color: "#4F6079", size: 0.075, x: 0.405, y: 0.56, align: "left", field: { label: "Roll no.", prefix: "Roll No: ", blank: "__________" } },
                  { text: "Subject: __________", fontId: "elegant", color: "#4F6079", size: 0.075, x: 0.405, y: 0.69, align: "left", field: { label: "Subject", prefix: "Subject: ", blank: "__________" } },
                  { text: "School: __________", fontId: "elegant", color: "#4F6079", size: 0.075, x: 0.405, y: 0.82, align: "left", field: { label: "School", prefix: "School: ", blank: "__________" } },
                ],
              }
            : /label/.test(p.slug)
            ? { views: ["3d"], model3d: "nameslip" }
            : p.slug.includes("exam-board")
              ? { views: ["3d"], model3d: "board", look: "mdf" }
              : {};
      const prints = p.category === "photo-albums-prints";
      return {
        ...SIMPLE,
        id: prints ? "prints" : "stationery",
        stepTitle: prints ? "Size & surface" : "Size",
        tools: { layout: p.personalisation.photoSlots.length > 1, style: p.personalisation.photoSlots.length > 1 },
        maxPhotos: 1,
        options:
          prints || p.slug.includes("visiting")
            ? [PRINT_FINISH]
            : /bill|receipt|voucher/.test(p.slug)
              ? [{ id: "copies", label: "Copies per set", kind: "chips", defaultId: "dup", choices: [{ id: "dup", label: "Duplicate" }, { id: "trip", label: "Triplicate", priceDelta: 150 }], note: "Carbonless copies, serially numbered." }]
              : /prescription|letterhead|envelope/.test(p.slug)
                ? [{ id: "paper", label: "Paper", kind: "chips", defaultId: "80", choices: [{ id: "80", label: "80 GSM" }, { id: "100", label: "100 GSM premium", priceDelta: 150 }] }]
                : p.slug.includes("calendar")
                  ? [{ id: "start", label: "Starts in", kind: "chips", defaultId: "jan", choices: [{ id: "jan", label: "January 2027" }, { id: "next", label: "Next month" }] }]
                  : [],
        ...cardModel,
        features: /bill|receipt|voucher|prescription|letterhead|envelope/.test(p.slug)
          ? [
              { icon: "layers", text: "Logo & details printed" },
              { icon: "diamond", text: "Sharp laser print" },
            ]
          : [],
      };
    }
    case "lamp":
      return {
        ...SIMPLE,
        id: "lamp",
        stepTitle: "Size & shape",
        // shown lit in 3D while it's designed: a round lamp is the moon, square and heart ones a lit photo panel
        views: ["3d"],
        model3d: "lamp",
        look: /illusion|3d-|led-acrylic/.test(p.slug) ? "illusion" : "moon",
        features: [
          { icon: "diamond", text: "Warm white LED" },
          { icon: "strip", text: "USB powered" },
        ],
      };
    case "acrylic":
      if (p.slug.includes("writing-pad")) {
        return { ...SIMPLE, id: "desk-acrylic", stepTitle: "Size", views: ["3d"], model3d: "board", look: "acrylic", features: [{ icon: "diamond", text: "Clear acrylic" }, { icon: "layers", text: "Steel clip" }] };
      }
      return { ...SIMPLE, id: "desk-acrylic", stepTitle: "Size", views: ["3d"], model3d: "acrylic", features: [{ icon: "diamond", text: "Premium clarity" }, { icon: "layers", text: "Stands on its own" }] };
    case "canvas":
      return { ...SIMPLE, id: "desk-canvas", stepTitle: "Size", views: ["3d"], model3d: "canvas" };
    default:
      if (p.slug === "wooden-desk-photo-stand") {
        return { ...SIMPLE, id: "simple", stepTitle: "Size", views: ["3d"], model3d: "woodblock", features: [{ icon: "layers", text: "Solid birch wood" }, { icon: "diamond", text: "Stands on its own" }] };
      }
      if (p.slug === "miniature-photo-stand") {
        return { ...SIMPLE, id: "simple", stepTitle: "Review", views: ["3d"], model3d: "easel", features: [{ icon: "diamond", text: "Glossy print on board" }, { icon: "layers", text: "Wooden easel" }] };
      }
      return { ...SIMPLE, id: "simple", stepTitle: "Review" };
  }
}

/** default choice of every option group */
export const defaultOptions = (pr: ProductProfile) => Object.fromEntries(pr.options.map((g) => [g.id, g.defaultId]));

/** extra price and a cart label for the chosen options */
/** the 3D mug's colours from the chosen options: tint = inside & handle, body = the outside (when coloured) */
export function mugColours(pr: ProductProfile, chosen: Record<string, string>) {
  const group = pr.options.find((g) => g.id === "colour");
  const hex = group?.choices.find((c) => c.id === (chosen.colour ?? group.defaultId))?.hex;
  const magic = !!group && !pr.options.some((g) => g.id === "style");
  const style = chosen.style ?? pr.options.find((g) => g.id === "style")?.defaultId;
  return { tint: hex, body: magic || style === "full" ? hex : undefined };
}

export function optionsSummary(pr: ProductProfile, chosen: Record<string, string>) {
  let delta = 0;
  const parts: string[] = [];
  for (const g of pr.options) {
    const c = g.choices.find((x) => x.id === chosen[g.id]) ?? g.choices.find((x) => x.id === g.defaultId);
    if (!c) continue;
    delta += c.priceDelta ?? 0;
    parts.push(g.id === "pages" ? c.label : `${g.label.replace(/ \(.*\)$/, "")}: ${c.label}`);
  }
  return { delta, label: parts.join(" · ") };
}

/** body measurements for the T-shirt size chart (inches) */
export const TEE_SIZE_CHART = [
  { size: "S", chest: 38, length: 26 },
  { size: "M", chest: 40, length: 27 },
  { size: "L", chest: 42, length: 28 },
  { size: "XL", chest: 44, length: 29 },
  { size: "XXL", chest: 46, length: 30 },
];

/* ───────────── name-only products (no photo): pencils, pens, monograms, illusion lamps ───────────── */

const sw = (id: string, label: string, hex: string): OptionChoice => ({ id, label, hex });
const METAL_TONES = [sw("gold", "Gold", "linear-gradient(135deg,#F6E27A,#C99A2E)"), sw("silver", "Silver", "linear-gradient(135deg,#F4F6F8,#9AA1A9)"), sw("rose", "Rose Gold", "linear-gradient(135deg,#F7C9B6,#C98A73)")];
const PEN_COLOURS = [sw("black", "Matte Black", "#1E1E1E"), sw("silver", "Silver", "#C9CDD2"), sw("navy", "Navy Blue", "#1F3A6E"), sw("red", "Red", "#B3202B"), sw("rose", "Rose Gold", "#D9A08A")];

function nameProfile(slug: string): ProductProfile {
  const base = { ...SIMPLE, id: "name" as const, stepTitle: "Name", sizeTitle: "Pack", maxPhotos: 0 };
  if (slug.includes("pencil")) {
    return {
      ...base,
      options: [{ id: "colour", label: "Pencil finish", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1E1E1E"), sw("natural", "Natural wood", "#E3C08F"), sw("mixed", "Mixed colours", "conic-gradient(#F05A5A,#F5C518,#3FB37F,#3A8EE6,#F05A5A)")] }],
      features: [
        { icon: "layers", text: "HB, eraser tip" },
        { icon: "diamond", text: "Name on every pencil" },
      ],
    };
  }
  if (slug.includes("monogram")) {
    return {
      ...base,
      sizeTitle: "Size",
      options: [{ id: "colour", label: "Mirror finish", kind: "swatch", defaultId: "gold", choices: METAL_TONES }],
      features: [
        { icon: "diamond", text: "Mirror acrylic" },
        { icon: "stud", text: "Fixings included" },
      ],
    };
  }
  if (slug.includes("illusion")) {
    return {
      ...base,
      sizeTitle: "Size",
      options: [
        {
          id: "light",
          label: "Light",
          kind: "chips",
          defaultId: "warm",
          choices: [
            { id: "warm", label: "Warm white" },
            { id: "rgb", label: "7 colours + remote", priceDelta: 200 },
          ],
        },
      ],
      features: [
        { icon: "diamond", text: "Laser engraved" },
        { icon: "strip", text: "USB powered" },
      ],
    };
  }
  // metal pens and the pen & keychain set
  return {
    ...base,
    options: [{ id: "colour", label: "Pen colour", kind: "swatch", defaultId: "black", choices: PEN_COLOURS }],
    features: [
      { icon: "diamond", text: "Laser engraved" },
      { icon: "layers", text: "Refillable ink" },
    ],
  };
}

/* ───────────── wall pieces with their own build (clocks, nameplates, cutouts, styled frames) ───────────── */

function wallPieceProfile(slug: string, mockup: string, slots: number): ProductProfile {
  const base = { ...SIMPLE, id: "wall-set" as const, stepTitle: "Size", tools: { layout: slots > 1, style: slots > 1 }, maxPhotos: slots > 1 ? 25 : 1 };
  if (slug.endsWith("-photo-frame") && mockup === "frame") {
    const alu = slug.startsWith("aluminium");
    return {
      ...base,
      views: ["3d"],
      model3d: "frame",
      look: alu ? "metal" : slug.startsWith("glitter") ? "glitter" : "moulding",
      stepTitle: "Size & frame",
      options: alu
        ? [{ id: "edge", label: "Edge colour", kind: "swatch", defaultId: "silver", choices: [sw("silver", "Brushed silver", "linear-gradient(135deg,#F4F6F8,#9AA1A9)"), sw("black", "Black", "#1E1E1E"), sw("gold", "Gold", "linear-gradient(135deg,#F6E27A,#C99A2E)")] }]
        : [{ id: "frame", label: "Frame colour", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1B1B1B"), sw("white", "White", "#F7F7F5"), sw("wood", "Walnut", "#7A4E2D")] }],
      features: alu
        ? [
            { icon: "layers", text: "1 mm aluminium" },
            { icon: "stud", text: "Hidden float mount" },
          ]
        : [
            { icon: "diamond", text: slug.startsWith("matte") ? "Matte, glare-free" : "Glossy lamination" },
            { icon: "frame", text: slug.startsWith("glitter") ? "Glitter frame" : "1-inch frame" },
            { icon: "hanger", text: "Metal hanging clamp" },
          ],
    };
  }
  if (slug.includes("clock")) {
    return {
      ...base,
      views: ["3d"],
      model3d: "clock",
      look: mockup === "acrylic" ? "acrylic" : "wood",
      options: [{ id: "hands", label: "Clock hands", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1E1E1E"), sw("gold", "Gold", "linear-gradient(135deg,#F6E27A,#C99A2E)"), sw("silver", "Silver", "linear-gradient(135deg,#F4F6F8,#9AA1A9)")] }],
      features: [
        { icon: "diamond", text: "Silent sweep" },
        { icon: "layers", text: "Battery included" },
      ],
    };
  }
  if (slug.includes("nameplate") || slug.includes("name-plate")) {
    return {
      ...base,
      views: ["3d"],
      model3d: "nameplate",
      options: [
        {
          id: "plate",
          label: "Plate",
          kind: "chips",
          defaultId: "black",
          choices: [
            { id: "black", label: "Black acrylic" },
            { id: "clear", label: "Clear acrylic" },
            { id: "wood", label: "Wood look", priceDelta: 100 },
          ],
        },
      ],
      features: [
        { icon: "diamond", text: "Weatherproof print" },
        { icon: "stud", text: "Steel standoffs" },
      ],
    };
  }
  if (slug.includes("gallery-wall")) {
    return {
      ...base,
      views: ["3d"],
      model3d: "gallery",
      stepTitle: "Frames",
      options: [{ id: "frame", label: "Frame colour", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1B1B1B"), sw("white", "White", "#F7F7F5"), sw("wood", "Walnut", "#7A4E2D")] }],
      features: [
        { icon: "frame", text: "Five matching frames" },
        { icon: "hanger", text: "Hanging template" },
      ],
    };
  }
  if (slug.includes("cutout")) {
    return {
      ...base,
      views: ["3d"],
      model3d: "acrylic",
      options: [
        {
          id: "mount",
          label: "Display",
          kind: "chips",
          defaultId: "stand",
          choices: [
            { id: "stand", label: "Table stand" },
            { id: "wall", label: "Wall mount" },
          ],
        },
      ],
      features: [
        { icon: "diamond", text: "Cut to your photo" },
        { icon: "layers", text: "5 mm acrylic" },
      ],
    };
  }
  if (mockup === "acrylic") {
    return {
      ...base,
      views: ["3d"],
      model3d: "acrylic",
      features: [
        { icon: "diamond", text: "Premium clarity" },
        { icon: "stud", text: "Wall studs included" },
      ],
    };
  }
  return base;
}
