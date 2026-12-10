import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Signs one Cloudinary upload so the browser can send a customer's photo straight to Cloudinary
 * without ever seeing the API secret.
 *
 * Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (server only).
 * Optional CLOUDINARY_UPLOAD_FOLDER (default "hugs-and-gifts").
 *
 * Every upload is pinned to <folder>/orders/<orderId>/<item> and to image formats only, and the
 * signature is valid for a single set of those values, so it can't be reused to put files elsewhere.
 * Cloudinary rejects signatures older than one hour.
 */
const FORMATS = "jpg,jpeg,png,webp,heic,heif,avif";

export async function POST(req: NextRequest) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) {
    // not set up: the checkout carries on and keeps the photos in the browser
    return NextResponse.json({ mode: "disabled" });
  }

  let body: { orderId?: unknown; item?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const orderId = String(body.orderId ?? "");
  const item = String(body.item ?? "");
  // order ids look like KS123456; item folders are "<n>-<product-slug>"
  if (!/^KS\d{6}$/.test(orderId) || !/^\d{1,2}-[a-z0-9-]{1,80}$/.test(item)) {
    return NextResponse.json({ error: "Invalid upload target" }, { status: 400 });
  }

  const base = (process.env.CLOUDINARY_UPLOAD_FOLDER || "hugs-and-gifts").replace(/^\/+|\/+$/g, "");
  const params = {
    allowed_formats: FORMATS,
    folder: `${base}/orders/${orderId}/${item}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  // Cloudinary's scheme: sorted "key=value" pairs joined with "&", then the secret, SHA-1 hashed
  const toSign = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const signature = createHash("sha1").update(toSign + secret).digest("hex");

  return NextResponse.json({
    mode: "cloudinary",
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    apiKey,
    signature,
    ...params,
  });
}
