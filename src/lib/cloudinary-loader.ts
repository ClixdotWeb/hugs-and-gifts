"use client";

import images from "@/data/cloudinary-images.json";

/**
 * Image loader for every next/image on the site (see next.config.ts). Images synced to Cloudinary
 * (npm run cloudinary:sync) are served from there, resized to the width asked for and compressed
 * automatically (f_auto, q_auto). Anything not synced yet — or the whole site if Cloudinary isn't
 * set up — keeps loading from public/ as before.
 */
const versions = images.v as Record<string, number>;

export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  // photos uploaded in the dashboard are already on Cloudinary: just add the size
  const up = src.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/);
  if (up) return `${up[1]}f_auto,c_limit,w_${width},q_${quality ?? "auto"}/${up[2]}`;
  // other full web addresses load as they are
  if (/^https?:\/\//.test(src)) return src;
  const path = src.split("?")[0];
  const version = versions[path];
  if (!images.cloud || !version) return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
  const id = `${images.folder}${path.replace(/\.[a-z0-9]+$/i, "")}`;
  return `https://res.cloudinary.com/${images.cloud}/image/upload/f_auto,c_limit,w_${width},q_${quality ?? "auto"}/v${version}/${id}`;
}
