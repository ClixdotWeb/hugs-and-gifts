/**
 * The shapes of the shop's records, shared by the dashboard, the API routes and the storefront.
 * No server code here, so client components can import it.
 */
import type { Order } from "./orders";

/* ───────────── orders ───────────── */

export const STAGES = ["New", "Checking photos", "Awaiting proof", "Printing", "Quality check", "Packed", "Shipped", "Delivered", "Cancelled"] as const;
export type Stage = (typeof STAGES)[number];
/** the stages an order moves through on the production board, in order */
export const PRODUCTION_STAGES: Stage[] = ["New", "Checking photos", "Awaiting proof", "Printing", "Quality check", "Packed"];

export type ItemCheck = "pending" | "approved" | "reupload";

export interface Shipment {
  courier: string;
  awb: string;
  trackingUrl?: string;
  shippedAt?: string;
  deliveredAt?: string;
}

/** an order as the shop keeps it: the customer's order plus what the team does with it */
export interface ShopOrder extends Order {
  stage: Stage;
  /** per cart item: has someone checked the customer's photos / text? */
  itemChecks: Record<string, ItemCheck>;
  shipment?: Shipment;
  /** the team's private notes */
  notes: { at: string; text: string }[];
  /** what happened, newest last */
  history: { at: string; text: string }[];
}

/** an item needs a look before printing when the customer added photos or text */
export const isPersonalised = (i: ShopOrder["items"][number]) => !!(i.uploads?.photos.length || i.personalText || i.designId || i.thumbnail);

/* ───────────── the other sections ───────────── */

export type ProofStatus = "Draft" | "Sent" | "Approved" | "Changes requested";
export interface Proof {
  orderId: string;
  itemName: string;
  imageUrl: string;
  note: string;
  status: ProofStatus;
  customerComment?: string;
  respondedAt?: string;
}

export type ReturnStatus = "Requested" | "Approved" | "Reprinting" | "Refunded" | "Completed" | "Rejected";
export interface ReturnCase {
  orderId: string;
  kind: "Return" | "Reprint" | "Refund";
  items: string;
  reason: string;
  details: string;
  resolution: "refund" | "replacement" | "credits";
  status: ReturnStatus;
  amount?: number;
  notes?: string;
}

export interface StoreCoupon {
  code: string;
  label: string;
  kind: "percent" | "flat" | "shipping";
  value: number;
  minSubtotal: number;
  maxDiscount?: number;
  active: boolean;
  showInOffers: boolean;
  expiresAt?: string;
}

export interface Banner {
  text: string;
  link?: string;
  linkLabel?: string;
  tone: "blue" | "rose" | "dark";
  active: boolean;
  startsAt?: string;
  endsAt?: string;
}

export interface ShopReview {
  productSlug: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  status: "Pending" | "Published" | "Hidden";
  reply?: string;
  date: string;
}

export interface Subscriber {
  email: string;
  source: string;
  status: "Subscribed" | "Unsubscribed";
}

export interface ShippingSettings {
  freeShippingThreshold: number;
  shippingFee: number;
  expressFee: number;
  codFee: number;
  defaultCourier: string;
  trackingUrlTemplate: string;
}

export interface PaymentSettings {
  codEnabled: boolean;
  codMaxOrder: number;
}

export interface StoreSettings {
  storeName: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  gstin: string;
  invoicePrefix: string;
  packingNote: string;
}

/** what the storefront needs from the dashboard (all of it is safe to show publicly) */
export interface StoreConfig {
  coupons: StoreCoupon[];
  shipping: Pick<ShippingSettings, "freeShippingThreshold" | "shippingFee" | "expressFee" | "codFee">;
  payments: PaymentSettings;
  banners: Banner[];
}
