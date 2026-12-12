/**
 * Server-side Cloudinary helpers (signing uploads, deleting images). Server only: they use
 * CLOUDINARY_API_SECRET. The checkout's order uploads use the same signing (api/uploads/sign).
 */
import { createHash } from "node:crypto";

export const cloudinaryConfigured = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
export const baseFolder = () => (process.env.CLOUDINARY_UPLOAD_FOLDER || "hugs-and-gifts").replace(/^\/+|\/+$/g, "");

export function signParams(params: Record<string, string>) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + process.env.CLOUDINARY_API_SECRET).digest("hex");
}

/** a signed upload into one folder, images only */
export function signedUpload(folder: string) {
  const params = { allowed_formats: "jpg,jpeg,png,webp,avif,heic,heif", folder, timestamp: String(Math.floor(Date.now() / 1000)) };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    signature: signParams(params),
    ...params,
  };
}

/** the public id of one of our Cloudinary image URLs, or undefined for anything else */
export function publicIdFromUrl(url: string) {
  const m = url.match(/^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/);
  if (!m || m[1] !== process.env.CLOUDINARY_CLOUD_NAME) return undefined;
  return m[2]
    .split("/")
    .filter((part, i, all) => !(i < all.length - 1 && (/^v\d+$/.test(part) || part.includes(",") || /^[a-z]{1,3}_/.test(part))))
    .join("/")
    .replace(/\.[a-z0-9]+$/i, "");
}

/** deletes images (by public id) from Cloudinary; ids outside our folder are ignored */
export async function destroyImages(ids: string[]) {
  const ours = ids.filter((id) => id.startsWith(`${baseFolder()}/`));
  if (!ours.length || !cloudinaryConfigured()) return;
  const auth = "Basic " + Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64");
  for (let i = 0; i < ours.length; i += 100) {
    const url = new URL(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/resources/image/upload`);
    for (const id of ours.slice(i, i + 100)) url.searchParams.append("public_ids[]", id);
    url.searchParams.set("invalidate", "true");
    await fetch(url, { method: "DELETE", headers: { Authorization: auth } });
  }
}

/** removes a (now empty) folder, ignoring failures */
export async function destroyFolder(path: string) {
  if (!cloudinaryConfigured() || !path.startsWith(`${baseFolder()}/`)) return;
  const auth = "Basic " + Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64");
  await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/folders/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "DELETE",
    headers: { Authorization: auth },
  }).catch(() => {});
}
