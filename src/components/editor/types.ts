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
}

export interface TextLayer {
  id: string;
  text: string;
  fontId: string;
  color: string;
  /** font size as a fraction of the print area's height */
  size: number;
  /** centre position, 0–1 of the print area */
  x: number;
  y: number;
}

export interface DesignState {
  shape: PrintShape;
  /** rectangle prints only: swap to landscape */
  landscape?: boolean;
  slots: SlotState[];
  texts: TextLayer[];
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

export const emptySlot = (): SlotState => ({ zoom: 1, rotation: 0, offsetX: 0, offsetY: 0 });
