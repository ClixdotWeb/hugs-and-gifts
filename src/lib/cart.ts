"use client";

import { createPersistedStore } from "./persisted-store";
import { linePrice } from "./pricing";

export interface CartItem {
  id: string;
  productSlug: string;
  productName: string;
  image: string;
  sizeId: string;
  sizeLabel: string;
  shapeId?: string;
  shapeLabel?: string;
  /** wall prints: chosen finish (see data/finishes.ts) */
  finishId?: string;
  finishLabel?: string;
  /** other chosen options, e.g. "Mug colour: Sky Blue" or "32 pages · Paper: Matte art paper" */
  optionsLabel?: string;
  /** name-only products (pencils, pens…): the name to print and the chosen options, for editing */
  personalText?: string;
  options?: Record<string, string>;
  unit: "Each" | "Each Pack";
  unitPrice: number;
  unitMrp?: number;
  quantity: number;
  maxQuantity: number;
  /** Saved design in IndexedDB (see design-db.ts) */
  designId?: string;
  /** Small JPEG data URL of the design for the cart thumbnail */
  thumbnail?: string;
  lowResWarning?: boolean;
  /** set on the order at checkout: where the photos were uploaded (see lib/photo-upload.ts) */
  uploads?: ItemUploads;
}

export interface ItemUploads {
  /** the customer's original photos, full quality, for printing */
  photos: { url: string; publicId: string; width: number; height: number; name?: string }[];
  /** the finished design preview */
  preview?: string;
}

interface CartState {
  items: CartItem[];
  couponCode: string;
  useCredits: boolean;
}

export const cartStore = createPersistedStore<CartState>("ks-cart", {
  items: [],
  couponCode: "",
  useCredits: false,
});

export const useCart = cartStore.useStore;

export function addToCart(item: Omit<CartItem, "id">, replaceId?: string) {
  const id = replaceId ?? `ci_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  cartStore.set((s) => {
    if (replaceId) return { ...s, items: s.items.map((i) => (i.id === replaceId ? { ...item, id } : i)) };
    return { ...s, items: [...s.items, { ...item, id }] };
  });
  return id;
}

export function updateQuantity(id: string, quantity: number) {
  cartStore.set((s) => ({
    ...s,
    items: s.items.map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(i.maxQuantity, quantity)) } : i)),
  }));
}

export function removeFromCart(id: string) {
  cartStore.set((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
}

export function setCoupon(code: string) {
  cartStore.set((s) => ({ ...s, couponCode: code.trim().toUpperCase() }));
}

export function setUseCredits(useCredits: boolean) {
  cartStore.set((s) => ({ ...s, useCredits }));
}

export function clearCart() {
  cartStore.set({ items: [], couponCode: "", useCredits: false });
}

export function cartSums(items: CartItem[]) {
  let subtotal = 0;
  let mrpTotal = 0;
  let count = 0;
  for (const i of items) {
    const lp = linePrice(i.unitPrice, i.quantity);
    subtotal += lp.total;
    mrpTotal += (i.unitMrp ?? i.unitPrice) * i.quantity;
    count += i.quantity;
  }
  return { subtotal, mrpTotal, count };
}

export function useCartCount() {
  return useCart().items.reduce((n, i) => n + i.quantity, 0);
}
