import type { Product } from "@/data/types";
import { brand } from "@/config/brand";

/** Volume discounts applied per line item. */
export const bulkTiers = [
  { min: 10, percentOff: 10 },
  { min: 5, percentOff: 5 },
];

export function bulkDiscountPercent(qty: number) {
  return bulkTiers.find((t) => qty >= t.min)?.percentOff ?? 0;
}

export function unitPrice(product: Product, sizeId: string, shapeId?: string) {
  const s = product.sizes.find((x) => x.id === sizeId) ?? product.sizes[0];
  const shape = product.shapes?.find((x) => x.id === shapeId);
  const price = s.price + (shape?.priceDelta ?? 0);
  const mrp = s.mrp ? s.mrp + (shape?.priceDelta ?? 0) : undefined;
  return { price, mrp: mrp && mrp > price ? mrp : undefined };
}

export function linePrice(unit: number, qty: number) {
  const pct = bulkDiscountPercent(qty);
  const gross = unit * qty;
  const total = Math.round(gross * (1 - pct / 100));
  return { gross, total, bulkSaving: gross - total, pct };
}

export interface Coupon {
  code: string;
  label: string;
  minSubtotal: number;
  kind: "percent" | "flat" | "shipping";
  value: number;
  maxDiscount?: number;
}

/** Demo coupons — move to your backend for real use. */
export const coupons: Coupon[] = [
  { code: "WELCOME10", label: "10% off your first order (up to ₹200)", minSubtotal: 0, kind: "percent", value: 10, maxDiscount: 200 },
  { code: "FLAT150", label: "₹150 off on orders above ₹1,499", minSubtotal: 1499, kind: "flat", value: 150 },
  { code: "FREESHIP", label: "Free standard delivery on any order", minSubtotal: 0, kind: "shipping", value: 0 },
];

export function findCoupon(code: string) {
  return coupons.find((c) => c.code === code.trim().toUpperCase());
}

export type DeliverySpeed = "standard" | "express";
export type PaymentMethod = "online" | "cod";

export interface TotalsInput {
  subtotal: number; // after bulk discounts
  mrpTotal: number;
  couponCode?: string;
  creditsToUse?: number;
  creditsAvailable?: number;
  delivery?: DeliverySpeed;
  payment?: PaymentMethod;
}

export function computeTotals(i: TotalsInput) {
  const coupon = i.couponCode ? findCoupon(i.couponCode) : undefined;
  let couponDiscount = 0;
  let couponError: string | undefined;
  let freeShipping = i.subtotal >= brand.freeShippingThreshold;

  if (i.couponCode && !coupon) couponError = "That code isn't valid.";
  else if (coupon && i.subtotal < coupon.minSubtotal)
    couponError = `Add items worth ₹${coupon.minSubtotal - i.subtotal} more to use ${coupon.code}.`;
  else if (coupon) {
    if (coupon.kind === "percent")
      couponDiscount = Math.min(Math.round((i.subtotal * coupon.value) / 100), coupon.maxDiscount ?? Infinity);
    if (coupon.kind === "flat") couponDiscount = coupon.value;
    if (coupon.kind === "shipping") freeShipping = true;
  }

  const shipping =
    i.subtotal === 0
      ? 0
      : (freeShipping ? 0 : brand.shippingFee) + (i.delivery === "express" ? brand.expressFee : 0);
  const codFee = i.payment === "cod" && i.subtotal > 0 ? brand.codFee : 0;
  const afterCoupon = Math.max(0, i.subtotal - couponDiscount);
  const credits = Math.min(i.creditsToUse ?? 0, i.creditsAvailable ?? 0, afterCoupon);
  const total = afterCoupon - credits + shipping + codFee;

  return {
    mrpTotal: i.mrpTotal,
    productSavings: Math.max(0, i.mrpTotal - i.subtotal),
    subtotal: i.subtotal,
    coupon: couponError ? undefined : coupon,
    couponError,
    couponDiscount: couponError ? 0 : couponDiscount,
    credits,
    shipping,
    codFee,
    total,
  };
}
