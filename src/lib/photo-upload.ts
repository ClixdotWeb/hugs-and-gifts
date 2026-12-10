"use client";

import type { CartItem, ItemUploads } from "./cart";
import { loadDesign } from "./design-db";

interface Signed {
  mode: "cloudinary" | "disabled";
  uploadUrl: string;
  apiKey: string;
  signature: string;
  allowed_formats: string;
  folder: string;
  timestamp: string;
}

async function sign(orderId: string, item: string): Promise<Signed> {
  const res = await fetch("/api/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, item }),
  });
  if (!res.ok) throw new Error("Could not prepare the photo upload.");
  return res.json();
}

/** one file (a Blob, or a data: URL such as the design preview) straight to Cloudinary */
async function send(s: Signed, file: Blob | string, name: string) {
  const form = new FormData();
  if (typeof file === "string") form.append("file", file);
  else form.append("file", file, name);
  form.append("api_key", s.apiKey);
  form.append("timestamp", s.timestamp);
  form.append("signature", s.signature);
  form.append("folder", s.folder);
  form.append("allowed_formats", s.allowed_formats);
  const res = await fetch(s.uploadUrl, { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message ?? "Photo upload failed.");
  return { url: data.secure_url as string, publicId: data.public_id as string, width: data.width as number, height: data.height as number };
}

/**
 * Uploads every personalised item's original photos (full quality, for printing) and its design
 * preview to Cloudinary, in <folder>/orders/<orderId>/<n>-<product>.
 * Returns the cart items with `uploads` filled in. Items without a design are returned unchanged.
 * Returns null when Cloudinary isn't set up, so the order simply keeps the photos in the browser.
 */
export async function uploadOrderPhotos(orderId: string, items: CartItem[], onProgress?: (done: number, total: number) => void): Promise<CartItem[] | null> {
  const designs = await Promise.all(items.map((i) => (i.designId ? loadDesign(i.designId).catch(() => undefined) : undefined)));
  const total = designs.reduce((n, d, i) => n + (d ? d.photos.length + (items[i].thumbnail ? 1 : 0) : 0), 0);
  if (total === 0) return items;

  let done = 0;
  const tick = () => onProgress?.(++done, total);
  onProgress?.(0, total);

  const out: CartItem[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const design = designs[i];
    if (!design) {
      out.push(item);
      continue;
    }
    const s = await sign(orderId, `${i + 1}-${item.productSlug}`.slice(0, 83));
    if (s.mode !== "cloudinary") return null;

    const uploads: ItemUploads = { photos: [] };
    // a few at a time: quick, without flooding a phone's connection
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(3, design.photos.length) }, async () => {
        while (next < design.photos.length) {
          const k = next++;
          const p = design.photos[k];
          uploads.photos[k] = { ...(await send(s, p.blob, p.name || `${p.id}.jpg`)), name: p.name };
          tick();
        }
      }),
    );
    if (item.thumbnail) {
      uploads.preview = (await send(s, item.thumbnail, "preview.jpg")).url;
      tick();
    }
    out.push({ ...item, uploads });
  }
  return out;
}
