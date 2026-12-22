export type Occasion =
  | "birthday"
  | "anniversary"
  | "wedding"
  | "valentines"
  | "mothers-day"
  | "fathers-day"
  | "housewarming"
  | "baby"
  | "corporate"
  | "festive"
  | "just-because";

export type Recipient =
  | "partner"
  | "parents"
  | "friend"
  | "kids"
  | "colleague"
  | "self"
  | "family"
  | "client";

/** what a customer can make on a product: one photo, a collage, a calendar or a message */
export type DesignKind = "photo" | "collage" | "calendar" | "message";

export type PrintShape = "rectangle" | "square" | "circle" | "heart";

/** How the live preview draws the product around the print area. */
export type MockupKind =
  | "frame"
  | "canvas"
  | "acrylic"
  | "mug"
  | "tshirt"
  | "phone"
  | "cushion"
  | "keychain"
  | "card"
  | "album"
  | "lamp"
  | "plain";

export interface SizeOption {
  id: string;
  label: string; // shown to shoppers, e.g. "8 x 10 in"
  /** print area in inches (used for the resolution check) */
  widthIn: number;
  heightIn: number;
  price: number; // selling price for one unit/pack in this size
  mrp?: number; // original price, shown struck through when higher
}

export interface ShapeOption {
  id: PrintShape;
  label: string;
  priceDelta: number;
}

/** A photo slot inside the print area, in 0–1 coordinates of the print area. */
export interface PhotoSlot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProductFaq {
  q: string;
  a: string;
}

export interface Review {
  author: string;
  rating: number;
  date: string; // ISO date
  title: string;
  body: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string; // category slug
  subcategory: string; // subcategory slug
  type: string; // product type used by filters and the finder, e.g. "Photo Frame"
  shortDescription: string;
  description: string;
  highlights: string[];
  images: string[]; // under /public/placeholders
  unit: "Each" | "Each Pack";
  packSize?: number;
  sizes: SizeOption[];
  shapes?: ShapeOption[];
  maxQuantity: number;
  personalisation: {
    photoSlots: PhotoSlot[];
    allowText: boolean;
    mockup: MockupKind;
    /** what customers can make on it (photo, collage, calendar, message); first = where the designer opens. Absent = the defaults in data/design-kinds.ts */
    designs?: DesignKind[];
  };
  /**
   * a product added in the dashboard can work exactly like a built-in one (its designer, options,
   * 3D build…): the built-in product's web address
   */
  basedOn?: string;
  /** choices this product doesn't offer (option group ids, e.g. "colour") */
  disabledOptions?: string[];
  /** other categories the product also shows in (its main one is `category`) */
  extraCategories?: string[];
  occasions: Occasion[];
  recipients: Recipient[];
  popular?: boolean;
  newIn?: boolean;
  rating: number;
  reviewCount: number;
  dispatchDays: number; // production time before shipping
  /**
   * The 3D view, as set in the dashboard: off, or a chosen model. Left out = automatic
   * (the model that suits the product's kind, see data/product-profiles.ts).
   */
  view3d?: { enabled: boolean; model?: string; look?: string };
}

export interface Subcategory {
  slug: string;
  name: string;
}

export interface Category {
  slug: string;
  name: string;
  /** "collection" = curated set (Popular, New In, Gifting); "category" = real category */
  kind: "category" | "collection";
  blurb: string;
  subcategories: Subcategory[];
}
