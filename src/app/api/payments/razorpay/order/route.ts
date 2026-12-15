import { NextResponse, type NextRequest } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { pricingConfigOf } from "@/lib/pricing-config";
import { priceCartOnServer, type PricingLine } from "@/lib/server-pricing";
import { getStoreConfig } from "@/lib/store-config";

/**
 * Creates a Razorpay order — TEST MODE ONLY.
 * - With RAZORPAY_KEY_ID (rzp_test_…) and RAZORPAY_KEY_SECRET set, calls Razorpay's Orders API.
 * - Without keys, returns { mode: "mock" } and the checkout shows a simulated payment sheet.
 * Live keys (rzp_live_…) are refused on purpose.
 */
export async function POST(req: NextRequest) {
  let body: {
    lines: PricingLine[];
    couponCode?: string;
    credits?: number;
    delivery: "standard" | "express";
    receipt: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  let totals;
  try {
    totals = priceCartOnServer({ ...body, payment: "online", catalog: await getCatalog(), config: pricingConfigOf(await getStoreConfig()) });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  const amountPaise = Math.round(totals.total * 100);

  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !secret) {
    return NextResponse.json({ mode: "mock", amount: amountPaise, total: totals.total });
  }
  if (!keyId.startsWith("rzp_test_")) {
    return NextResponse.json({ error: "Only Razorpay test keys are allowed in this build." }, { status: 400 });
  }

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}`,
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: String(body.receipt).slice(0, 40) }),
  });
  if (!res.ok) {
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
  const order = (await res.json()) as { id: string; amount: number };
  return NextResponse.json({ mode: "razorpay", keyId, orderId: order.id, amount: order.amount, total: totals.total });
}
