"use client";

import type { Address } from "./auth";
import type { CartItem } from "./cart";
import { createPersistedStore } from "./persisted-store";

export type OrderStatus = "Placed" | "Printing" | "Quality check" | "Shipped" | "Out for delivery" | "Delivered";
export const ORDER_STEPS: OrderStatus[] = ["Placed", "Printing", "Quality check", "Shipped", "Out for delivery", "Delivered"];

export interface ReturnRequest {
  itemIds: string[];
  reason: string;
  details: string;
  resolution: "refund" | "replacement" | "credits";
  createdAt: string;
  status: "Requested" | "Approved" | "Completed";
}

export interface Order {
  id: string;
  createdAt: string;
  phone: string;
  email: string;
  items: CartItem[];
  address: Address;
  delivery: "standard" | "express";
  payment: { method: "online" | "cod"; status: "paid" | "pending"; reference?: string };
  totals: {
    subtotal: number;
    couponDiscount: number;
    couponCode?: string;
    credits: number;
    shipping: number;
    codFee: number;
    total: number;
  };
  estimatedDelivery: string;
  cancelled?: boolean;
  returnRequest?: ReturnRequest;
}

export const ordersStore = createPersistedStore<{ orders: Order[] }>("ks-orders", { orders: [] });
export const useOrders = ordersStore.useStore;

export function newOrderId() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `KS${n}`;
}

export function saveOrder(o: Order) {
  ordersStore.set((s) => ({ orders: [o, ...s.orders] }));
}

/** tells the shop about a cancel or a return request (the dashboard's copy of the order) */
export function syncOrderToShop(o: Pick<Order, "id" | "phone">, body: { action: "cancel" } | { action: "return"; returnRequest: ReturnRequest }) {
  return fetch(`/api/orders/${encodeURIComponent(o.id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: o.phone, ...body }),
  }).catch(() => undefined);
}

export function updateOrder(id: string, patch: Partial<Order>) {
  ordersStore.set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
}

/**
 * Demo tracking: status advances with time since the order was placed.
 * Replace with your courier's tracking API.
 */
export function orderProgress(o: Order, now = Date.now()) {
  if (o.cancelled) return { status: "Cancelled" as const, stepIndex: -1 };
  const hours = (now - new Date(o.createdAt).getTime()) / 36e5;
  const thresholds = [0, 2, 20, 30, 70, 80];
  let stepIndex = 0;
  thresholds.forEach((t, i) => {
    if (hours >= t) stepIndex = i;
  });
  return { status: ORDER_STEPS[stepIndex], stepIndex };
}

export function canCancel(o: Order) {
  return !o.cancelled && orderProgress(o).stepIndex <= 1;
}

export function canReturn(o: Order) {
  if (o.cancelled || o.returnRequest) return false;
  const p = orderProgress(o);
  const days = (Date.now() - new Date(o.createdAt).getTime()) / 864e5;
  return p.status === "Delivered" && days <= 33;
}
