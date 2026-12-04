"use client";

import { useSyncExternalStore } from "react";

/** Open/closed state of the slide-in cart, shared by the header, bottom nav and product page. */
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function openCart() {
  open = true;
  emit();
}
export function closeCart() {
  open = false;
  emit();
}
export function useCartDrawerOpen() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
    () => false,
  );
}
