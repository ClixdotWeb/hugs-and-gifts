import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/** Verifies the Razorpay payment signature: HMAC_SHA256(order_id|payment_id, key_secret). */
export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return NextResponse.json({ verified: false, error: "Payments are not configured." }, { status: 400 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = (await req.json().catch(() => ({}))) as Record<string, string>;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ verified: false, error: "Missing payment details." }, { status: 400 });
  }
  const expected = createHmac("sha256", secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(razorpay_signature);
  const verified = a.length === b.length && timingSafeEqual(a, b);
  return NextResponse.json({ verified }, { status: verified ? 200 : 400 });
}
