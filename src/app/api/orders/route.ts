import { NextResponse, type NextRequest } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { getOrder, saveNewOrder, toShopOrder } from "@/lib/admin/orders";
import type { Order } from "@/lib/orders";
import { pricingConfigOf } from "@/lib/pricing-config";
import { priceCartOnServer } from "@/lib/server-pricing";
import { getStoreConfig } from "@/lib/store-config";

/**
 * The checkout sends each placed order here, so it shows up in the dashboard (Sales → Orders).
 * The prices are checked again on the server and online payments are confirmed with Razorpay;
 * anything that doesn't match is written in the order's history for the team to look at.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 3_000_000) return NextResponse.json({ error: "Order too large" }, { status: 413 });
  let o: Order;
  try {
    o = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!/^KS\d{6}$/.test(String(o?.id)) || !Array.isArray(o.items) || !o.items.length || !o.address || !o.payment || !o.totals) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }
  // the checkout retries: the same order twice is fine
  if (await getOrder(o.id)) return NextResponse.json({ ok: true });

  const notes: string[] = [];
  try {
    const config = pricingConfigOf(await getStoreConfig());
    const server = priceCartOnServer({
      catalog: await getCatalog(),
      config,
      lines: o.items.map((i) => ({ productSlug: i.productSlug, sizeId: i.sizeId, shapeId: i.shapeId, quantity: i.quantity })),
      couponCode: o.totals.couponCode,
      credits: o.totals.credits,
      delivery: o.delivery === "express" ? "express" : "standard",
      payment: o.payment.method === "cod" ? "cod" : "online",
    });
    if (Math.abs(server.total - o.totals.total) > 1) notes.push(`Check the price: the shop's price for this cart is ₹${server.total}, the customer saw ₹${o.totals.total}.`);
  } catch (e) {
    notes.push(`Couldn't re-check the price: ${(e as Error).message}`);
  }

  // online payments: ask Razorpay whether the money really came in
  if (o.payment.method === "online") {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !secret) notes.push("Test payment: Razorpay isn't connected, so no money was taken.");
    else if (!o.payment.reference) {
      o.payment = { ...o.payment, status: "pending" };
      notes.push("No payment reference came with this order. Check Razorpay before making it.");
    } else {
      try {
        const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(o.payment.reference)}`, {
          headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}` },
        });
        const p = res.ok ? ((await res.json()) as { status: string; amount: number }) : undefined;
        if (!p || !["captured", "authorized"].includes(p.status)) {
          o.payment = { ...o.payment, status: "pending" };
          notes.push(`Razorpay says this payment is "${p?.status ?? "not found"}". Check it before making the order.`);
        } else if (Math.abs(p.amount / 100 - o.totals.total) > 1) notes.push(`Razorpay received ₹${p.amount / 100}, the order total is ₹${o.totals.total}.`);
      } catch {
        notes.push("Couldn't reach Razorpay to confirm the payment.");
      }
    }
  }

  // big preview images are kept only when there's no uploaded copy
  o.items = o.items.map((i) => (i.thumbnail && i.thumbnail.length > 150_000 && i.uploads?.preview ? { ...i, thumbnail: undefined } : i));
  await saveNewOrder(toShopOrder(o, notes));
  return NextResponse.json({ ok: true });
}
