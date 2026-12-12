"use client";

import { useSyncExternalStore } from "react";

/**
 * What the product page is showing, shared between the buying options and the photo gallery
 * (they are separate components): the chosen options and size, and — once personalised —
 * the customer's design, so the gallery can show it in 3D.
 */
export interface ProductView {
  opts: Record<string, string>;
  sizeId?: string;
  /** the finished design as an image (data URL), after personalising */
  art?: string;
  photos?: number;
  shape?: string;
}

const EMPTY: ProductView = { opts: {} };
const stores = new Map<string, { state: ProductView; listeners: Set<() => void> }>();
const storeFor = (slug: string) => {
  let s = stores.get(slug);
  if (!s) stores.set(slug, (s = { state: EMPTY, listeners: new Set() }));
  return s;
};

export function setProductView(slug: string, patch: Partial<ProductView>) {
  const s = storeFor(slug);
  s.state = { ...s.state, ...patch, opts: { ...s.state.opts, ...patch.opts } };
  s.listeners.forEach((l) => l());
}

export function useProductView(slug: string) {
  const s = storeFor(slug);
  return useSyncExternalStore(
    (l) => {
      s.listeners.add(l);
      return () => s.listeners.delete(l);
    },
    () => s.state,
    () => EMPTY,
  );
}
