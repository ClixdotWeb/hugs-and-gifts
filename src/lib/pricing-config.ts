import { defaultPricingConfig, type PricingConfig } from "./pricing";
import type { StoreConfig } from "./shop-types";

/** turns the store config into what pricing.computeTotals needs (expired coupons left out) */
export function pricingConfigOf(c: StoreConfig | undefined, now = Date.now()): PricingConfig {
  if (!c) return defaultPricingConfig;
  return {
    ...c.shipping,
    coupons: c.coupons
      .filter((x) => x.active && (!x.expiresAt || new Date(x.expiresAt).getTime() + 864e5 > now))
      .map(({ code, label, kind, value, minSubtotal, maxDiscount }) => ({ code, label, kind, value, minSubtotal, maxDiscount })),
  };
}
