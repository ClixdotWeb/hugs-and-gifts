/**
 * The storefront's settings from the dashboard: coupons, delivery charges, payment options and
 * announcement banners. Cached, and refreshed the moment the dashboard saves (tag "store-config").
 * Server only.
 */
import { cacheLife, cacheTag } from "next/cache";
import { brand } from "@/config/brand";
import { getRecord, listRecords } from "@/lib/admin/store";
import { coupons as builtInCoupons } from "@/lib/pricing";
import type { Banner, PaymentSettings, ShippingSettings, StoreConfig, StoreCoupon, StoreSettings } from "@/lib/shop-types";

export const STORE_CONFIG_TAG = "store-config";

export const DEFAULT_SHIPPING: ShippingSettings = {
  freeShippingThreshold: brand.freeShippingThreshold,
  shippingFee: brand.shippingFee,
  expressFee: brand.expressFee,
  codFee: brand.codFee,
  defaultCourier: "Delhivery",
  trackingUrlTemplate: "https://www.delhivery.com/track/package/{awb}",
};

export const DEFAULT_PAYMENTS: PaymentSettings = { codEnabled: true, codMaxOrder: 5000 };

export const DEFAULT_STORE: StoreSettings = {
  storeName: brand.name,
  email: brand.email,
  phone: brand.phone,
  whatsapp: brand.whatsappNumber,
  address: brand.address,
  gstin: "",
  invoicePrefix: "HG",
  packingNote: "Made with love, just for you. Thank you for gifting with us!",
};

export const DEFAULT_COUPONS: { id: string; data: StoreCoupon }[] = builtInCoupons.map((c) => ({
  id: c.code,
  data: { ...c, active: true, showInOffers: true },
}));

const SETTINGS = "settings";

/** one settings page's values, with defaults for anything not saved yet */
export async function getSettings<T extends object>(id: "store" | "shipping" | "payments", defaults: T): Promise<T> {
  try {
    const rec = await getRecord<Partial<T>>(SETTINGS, id);
    return { ...defaults, ...(rec?.data ?? {}) };
  } catch {
    return defaults;
  }
}

/** the coupons customers can use right now (built-in ones until the dashboard has its own) */
async function activeCoupons(): Promise<StoreCoupon[]> {
  const [rows, seeded] = await Promise.all([listRecords<StoreCoupon>("coupons"), getRecord("_meta", "seeded:coupons")]);
  // until the Coupons page has taken over the built-in coupons, they count alongside any added ones
  const added = rows.map((r) => r.data);
  const list = seeded ? added : [...DEFAULT_COUPONS.map((c) => c.data).filter((d) => !added.some((a) => a.code === d.code)), ...added];
  return list.filter((c) => c.active);
}

export async function getStoreConfig(): Promise<StoreConfig> {
  "use cache";
  cacheTag(STORE_CONFIG_TAG);
  cacheLife("minutes");
  try {
    const [coupons, shipping, payments, banners] = await Promise.all([
      activeCoupons(),
      getSettings("shipping", DEFAULT_SHIPPING),
      getSettings("payments", DEFAULT_PAYMENTS),
      listRecords<Banner>("banners"),
    ]);
    const { freeShippingThreshold, shippingFee, expressFee, codFee } = shipping;
    return { coupons, shipping: { freeShippingThreshold, shippingFee, expressFee, codFee }, payments, banners: banners.map((b) => b.data).filter((b) => b.active) };
  } catch {
    // the store can't be read: sell with the built-in settings
    const { freeShippingThreshold, shippingFee, expressFee, codFee } = DEFAULT_SHIPPING;
    return { coupons: DEFAULT_COUPONS.map((c) => c.data), shipping: { freeShippingThreshold, shippingFee, expressFee, codFee }, payments: DEFAULT_PAYMENTS, banners: [] };
  }
}
