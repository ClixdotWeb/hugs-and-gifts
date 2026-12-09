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
export type Model3D = "mug" | "acrylic" | "canvas" | "board";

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
  views: ViewKind[];
  model3d?: Model3D;
  options: OptionGroup[];
  features: { icon: FeatureIcon; text: string }[];
  sizeChart?: boolean;
  /** shown under the price */
  priceNote?: string;
}

const MUG_COLOURS: OptionChoice[] = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "sky", label: "Sky Blue", hex: "#7CC4F2" },
  { id: "blue", label: "Blue", hex: "#1E5FD8" },
  { id: "pink", label: "Pink", hex: "#F48FB8" },
  { id: "maroon", label: "Maroon", hex: "#7A1F2B" },
  { id: "green", label: "Green", hex: "#1F8A4C" },
  { id: "light-green", label: "Light Green", hex: "#9BD67C" },
  { id: "yellow", label: "Yellow", hex: "#F7D23E" },
  { id: "orange", label: "Orange", hex: "#F58A2E" },
  { id: "black", label: "Black", hex: "#1B1B1B" },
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

export function profileFor(p: Pick<Product, "slug" | "category" | "personalisation">): ProductProfile {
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
        tools: { layout: true, style: true },
        maxPhotos: 4,
        views: ["product", "3d"],
        model3d: "mug",
        options: p.slug.includes("magic")
          ? []
          : [{ id: "colour", label: "Mug colour (inside & handle)", kind: "swatch", defaultId: "white", choices: MUG_COLOURS }],
        features: [
          { icon: "layers", text: "Ceramic, gloss finish" },
          { icon: "diamond", text: "Microwave safe" },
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
        return { ...SIMPLE, id: "keychain", stepTitle: "Finish", options: [{ id: "finish", label: "Finish", kind: "swatch", defaultId: "black", choices: [sw("black", "Black", "#1E1E1E"), sw("silver", "Silver", "linear-gradient(135deg,#F4F6F8,#9AA1A9)"), sw("gold", "Gold", "linear-gradient(135deg,#F6E27A,#C99A2E)")] }], features: [{ icon: "diamond", text: "Laser engraved" }, { icon: "layers", text: "Gift box" }] };
      }
      if (p.slug.includes("ornament")) {
        return { ...SIMPLE, id: "keychain", stepTitle: "Options", options: [{ id: "ribbon", label: "Ribbon", kind: "swatch", defaultId: "red", choices: [sw("red", "Red", "#C62632"), sw("green", "Green", "#1F7A4C"), sw("gold", "Gold", "#D6A93B")] }], features: [{ icon: "diamond", text: "Printed both sides" }, { icon: "strip", text: "Satin ribbon" }] };
      }
      return {
        ...SIMPLE,
        id: "keychain",
        stepTitle: "Options",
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
        features: [
          { icon: "diamond", text: "Warm white LED" },
          { icon: "strip", text: "USB powered" },
        ],
      };
    case "acrylic":
      return { ...SIMPLE, id: "desk-acrylic", stepTitle: "Size", views: ["product", "3d"], model3d: "acrylic", features: [{ icon: "diamond", text: "Premium clarity" }, { icon: "layers", text: "Stands on its own" }] };
    case "canvas":
      return { ...SIMPLE, id: "desk-canvas", stepTitle: "Size", views: ["product", "3d"], model3d: "canvas" };
    default:
      return { ...SIMPLE, id: "simple", stepTitle: "Review" };
  }
}

/** default choice of every option group */
export const defaultOptions = (pr: ProductProfile) => Object.fromEntries(pr.options.map((g) => [g.id, g.defaultId]));

/** extra price and a cart label for the chosen options */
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
      views: mockup === "acrylic" ? ["product", "3d"] : ["product"],
      model3d: mockup === "acrylic" ? "acrylic" : undefined,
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
  if (slug.includes("cutout")) {
    return {
      ...base,
      views: ["product", "3d"],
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
      views: ["product", "3d"],
      model3d: "acrylic",
      features: [
        { icon: "diamond", text: "Premium clarity" },
        { icon: "stud", text: "Wall studs included" },
      ],
    };
  }
  return base;
}
