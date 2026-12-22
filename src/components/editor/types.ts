import type { MockupKind, PhotoSlot, PrintShape } from "@/data/types";

export interface SlotState {
  photoId?: string;
  /** 1 = photo just covers the slot */
  zoom: number;
  /** degrees */
  rotation: number;
  /** pan offset as a fraction of the slot's width / height */
  offsetX: number;
  offsetY: number;
  /** percent, 100 = unchanged */
  brightness?: number;
  contrast?: number;
  saturation?: number;
  /** show the whole photo inside the slot (background fills the rest) instead of covering it */
  fit?: boolean;
  /** not adjusted yet: tall photos show their top part, so heads aren't cut off */
  auto?: boolean;
}

/** CSS / canvas filter for a slot's photo adjustments ("none" when untouched) */
export function slotFilter(s: Pick<SlotState, "brightness" | "contrast" | "saturation">) {
  const b = s.brightness ?? 100;
  const c = s.contrast ?? 100;
  const sa = s.saturation ?? 100;
  return b === 100 && c === 100 && sa === 100 ? "none" : `brightness(${b}%) contrast(${c}%) saturate(${sa}%)`;
}

export interface TextLayer {
  id: string;
  text: string;
  fontId: string;
  color: string;
  /** font size as a fraction of the print area's height */
  size: number;
  /** centre position, 0–1 of the print area (the left edge when align is "left") */
  x: number;
  y: number;
  align?: "left";
}

export interface DesignTitle {
  text: string;
  sub: string;
  fontId: string;
  place: "top" | "bottom";
}

/** a printed month calendar beside the photos (photo frames, acrylic prints, photo lamps) */
export interface DesignCalendar {
  /** 0 = January */
  month: number;
  year: number;
  /** a day of that month printed inside a heart (birthday, anniversary…) */
  markDay?: number;
  place: "top" | "bottom";
}

export interface DesignState {
  shape: PrintShape;
  /** rectangle prints only: swap to landscape */
  landscape?: boolean;
  /** rectangle prints only: print as a square (shorter side) */
  square?: boolean;
  /** one entry per photo in the current layout */
  slots: SlotState[];
  /** free-placed text from older designs (still rendered and draggable) */
  texts: TextLayer[];
  /** collage layout id (see layouts.ts); absent = the product's own layout */
  layoutId?: string;
  gap?: "none" | "thin" | "wide";
  border?: "none" | "slim" | "wide";
  background?: string;
  /** a printed finish around the design: "slip" = rounded photo and a dashed border (name slips) */
  decor?: "slip";
  title?: DesignTitle;
  calendar?: DesignCalendar;
  /** "message": words only, no photos (the photos stay, hidden, if they switch back) */
  kind?: "message";
  message?: import("./panel-mug").MessageArt;
  /** product options chosen in step 2 (mug colour, pages…), see data/product-profiles.ts */
  options?: Record<string, string>;
  /** the three-panel mug's design (see panel-mug.ts); its photos are kept with the design like any other */
  panelMug?: import("./panel-mug").PanelDesign;
}

export interface EditorPhoto {
  id: string;
  name: string;
  width: number;
  height: number;
  blob: Blob;
  url: string;
  img: HTMLImageElement;
}

export interface PrintSpec {
  widthIn: number;
  heightIn: number;
  shape: PrintShape;
  slots: PhotoSlot[];
  mockup: MockupKind;
}

export const emptySlot = (): SlotState => ({ zoom: 1, rotation: 0, offsetX: 0, offsetY: 0, auto: true });
