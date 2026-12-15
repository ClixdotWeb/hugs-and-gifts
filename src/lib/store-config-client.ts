"use client";

import { useSyncExternalStore } from "react";
import { defaultPricingConfig, type PricingConfig } from "./pricing";
import { pricingConfigOf } from "./pricing-config";
import type { StoreConfig } from "./shop-types";

/* the storefront loads the dashboard's settings once per visit (from /api/store-config) */
let state: { config?: StoreConfig; pricing: PricingConfig; offers: PricingConfig["coupons"] } = {
  pricing: defaultPricingConfig,
  offers: defaultPricingConfig.coupons,
};
let started = false;
const listeners = new Set<() => void>();

function load() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch("/api/store-config")
    .then((r) => (r.ok ? (r.json() as Promise<StoreConfig>) : undefined))
    .then((config) => {
      if (!config) return;
      const pricing = pricingConfigOf(config);
      const shown = new Set(config.coupons.filter((c) => c.showInOffers).map((c) => c.code));
      state = { config, pricing, offers: pricing.coupons.filter((c) => shown.has(c.code)) };
      listeners.forEach((l) => l());
    })
    .catch(() => {});
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  return () => listeners.delete(l);
}

const serverState = { pricing: defaultPricingConfig, offers: defaultPricingConfig.coupons } as typeof state;

/** the dashboard's coupons, delivery charges, payment options and banners (defaults until loaded) */
export function useStoreConfig() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}
