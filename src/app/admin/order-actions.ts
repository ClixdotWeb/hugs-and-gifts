"use server";

import { requireAdmin } from "@/lib/admin/guard";
import { changeOrder } from "@/lib/admin/orders";
import { DEFAULT_SHIPPING, getSettings } from "@/lib/store-config";
import { STAGES, type ItemCheck, type ShopOrder, type Stage } from "@/lib/shop-types";

export type OrderResult = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<unknown>): Promise<OrderResult> {
  try {
    await requireAdmin();
    await fn();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function setStage(id: string, stage: Stage) {
  return run(async () => {
    if (!STAGES.includes(stage)) throw new Error("Unknown stage.");
    await changeOrder(id, (o) => ({ ...o, stage, cancelled: stage === "Cancelled" }), `Moved to ${stage}`);
  });
}

/** marks a personalised item's photos / text as fine to print, or asks the customer for new ones */
export async function setItemCheck(id: string, itemId: string, check: ItemCheck) {
  return run(async () => {
    await changeOrder(
      id,
      (o) => {
        const item = o.items.find((i) => i.id === itemId);
        if (!item) throw new Error("That item isn't in the order.");
        const itemChecks = { ...o.itemChecks, [itemId]: check };
        const allOk = Object.values(itemChecks).every((c) => c === "approved");
        // every item checked: the order is ready for the printer
        const stage: Stage = allOk && (o.stage === "New" || o.stage === "Checking photos") ? "Printing" : o.stage;
        return { ...o, itemChecks, stage };
      },
      check === "approved" ? "Photos checked and approved" : check === "reupload" ? "Asked the customer for better photos" : "Photo check reopened",
    );
  });
}

export async function saveShipment(id: string, input: { courier: string; awb: string; trackingUrl?: string }) {
  return run(async () => {
    const courier = input.courier.trim();
    const awb = input.awb.trim();
    if (!courier || !awb) throw new Error("Fill in the courier and the tracking number.");
    let trackingUrl = input.trackingUrl?.trim();
    if (!trackingUrl) {
      const { trackingUrlTemplate } = await getSettings("shipping", DEFAULT_SHIPPING);
      if (trackingUrlTemplate.includes("{awb}")) trackingUrl = trackingUrlTemplate.replace("{awb}", encodeURIComponent(awb));
    }
    await changeOrder(
      id,
      (o) => ({ ...o, stage: "Shipped", shipment: { courier, awb, trackingUrl, shippedAt: o.shipment?.shippedAt ?? new Date().toISOString() } }),
      `Shipped with ${courier} (${awb})`,
    );
  });
}

export async function markDelivered(id: string) {
  return run(() =>
    changeOrder(id, (o) => ({ ...o, stage: "Delivered", shipment: o.shipment ? { ...o.shipment, deliveredAt: new Date().toISOString() } : o.shipment }), "Delivered"),
  );
}

export async function markPaid(id: string) {
  return run(() => changeOrder(id, (o) => ({ ...o, payment: { ...o.payment, status: "paid" } }), "Payment received"));
}

export async function addNote(id: string, text: string) {
  return run(async () => {
    const t = text.trim().slice(0, 2000);
    if (!t) throw new Error("Write a note first.");
    await changeOrder(id, (o: ShopOrder) => ({ ...o, notes: [...(o.notes ?? []), { at: new Date().toISOString(), text: t }] }));
  });
}
