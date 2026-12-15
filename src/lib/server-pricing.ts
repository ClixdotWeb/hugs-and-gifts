import { getProduct } from "@/data/products";
import type { Product } from "@/data/types";
import { computeTotals, linePrice, unitPrice, type DeliverySpeed, type PaymentMethod, type PricingConfig } from "./pricing";

export interface PricingLine {
  productSlug: string;
  sizeId: string;
  shapeId?: string;
  quantity: number;
}

/**
 * Re-prices a cart on the server from catalogue data, so the payment amount
 * can't be tampered with in the browser.
 * NOTE: credits live in the browser in this demo; with a real backend, read the
 * customer's credit balance from your database here.
 */
export function priceCartOnServer(input: {
  /** the live catalogue (getCatalog()), so products added in the dashboard can be bought */
  catalog?: Product[];
  lines: PricingLine[];
  couponCode?: string;
  credits?: number;
  delivery: DeliverySpeed;
  payment: PaymentMethod;
  /** the dashboard's coupons and delivery charges */
  config?: PricingConfig;
}) {
  let subtotal = 0;
  let mrpTotal = 0;
  for (const l of input.lines) {
    const p = getProduct(l.productSlug, input.catalog);
    if (!p) throw new Error(`Unknown product ${l.productSlug}`);
    if (!p.sizes.some((s) => s.id === l.sizeId)) throw new Error(`Unknown size for ${p.name}`);
    const qty = Math.max(1, Math.min(p.maxQuantity, Math.floor(l.quantity)));
    const { price, mrp } = unitPrice(p, l.sizeId, l.shapeId);
    subtotal += linePrice(price, qty).total;
    mrpTotal += (mrp ?? price) * qty;
  }
  return computeTotals({
    subtotal,
    mrpTotal,
    couponCode: input.couponCode,
    creditsToUse: input.credits ?? 0,
    creditsAvailable: input.credits ?? 0,
    delivery: input.delivery,
    payment: input.payment,
    config: input.config,
  });
}
