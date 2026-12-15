/** The shop's orders (sent by the checkout, see api/orders) and what the team does with them. Server only. */
import type { Order } from "@/lib/orders";
import { isPersonalised, type ReturnCase, type ShopOrder, type Stage } from "@/lib/shop-types";
import { getRecord, listRecords, putRecord, updateRecord } from "./store";

export const ORDERS = "orders";

export async function listOrders(): Promise<ShopOrder[]> {
  return (await listRecords<ShopOrder>(ORDERS)).map((r) => r.data).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getOrder(id: string) {
  return (await getRecord<ShopOrder>(ORDERS, id))?.data;
}

/** changes an order and notes what happened in its history */
export async function changeOrder(id: string, change: (o: ShopOrder) => ShopOrder, happened?: string) {
  const rec = await updateRecord<ShopOrder>(ORDERS, id, (o) => {
    const next = change(o);
    return happened ? { ...next, history: [...(next.history ?? []), { at: new Date().toISOString(), text: happened }] } : next;
  });
  if (!rec) throw new Error(`Order ${id} no longer exists.`);
  return rec.data;
}

/** a new order from the checkout, ready for the team */
export function toShopOrder(o: Order, notes: string[]): ShopOrder {
  const now = new Date().toISOString();
  const personalised = o.items.some(isPersonalised);
  return {
    ...o,
    stage: o.cancelled ? "Cancelled" : personalised ? "Checking photos" : "New",
    itemChecks: Object.fromEntries(o.items.filter(isPersonalised).map((i) => [i.id, "pending" as const])),
    notes: [],
    history: [{ at: now, text: `Order placed (${o.payment.method === "cod" ? "cash on delivery" : "paid online"})` }, ...notes.map((text) => ({ at: now, text }))],
  };
}

export async function saveNewOrder(o: ShopOrder) {
  await putRecord(ORDERS, o.id, o, o.createdAt);
}

/** a customer's return / reprint request becomes a case on the Returns page */
export async function openReturnCase(o: ShopOrder) {
  const r = o.returnRequest;
  if (!r) return;
  const names = o.items.filter((i) => r.itemIds.includes(i.id)).map((i) => `${i.productName} × ${i.quantity}`);
  const data: ReturnCase = {
    orderId: o.id,
    kind: r.resolution === "replacement" ? "Reprint" : r.resolution === "refund" ? "Refund" : "Return",
    items: names.join(", "),
    reason: r.reason,
    details: r.details,
    resolution: r.resolution,
    status: "Requested",
  };
  await putRecord("returns", `R-${o.id}`, data);
}

/** where an order is, in the customer's words (for the customer's own order page) */
export const CUSTOMER_STAGE: Record<Stage, string> = {
  New: "Order placed",
  "Checking photos": "Checking your photos",
  "Awaiting proof": "Waiting for your approval",
  Printing: "Printing",
  "Quality check": "Quality check",
  Packed: "Packed",
  Shipped: "Shipped",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
};
