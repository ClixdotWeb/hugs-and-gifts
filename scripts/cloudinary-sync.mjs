#!/usr/bin/env node
/**
 * Mirrors the site's images (everything in public/) to Cloudinary, in <folder>/site/…
 *
 *   npm run cloudinary:sync            upload new/changed images, delete removed ones
 *   npm run cloudinary:sync -- --dry   show what would change, change nothing
 *
 * - New or changed files (by content hash) are uploaded, keeping their folders:
 *   public/placeholders/mug-1.webp → hugs-and-gifts/site/placeholders/mug-1
 * - Files or folders deleted from public/ are deleted from Cloudinary too, and folders left
 *   empty are removed. Only <folder>/site/ is ever touched — customer order photos in
 *   <folder>/orders/ are never deleted.
 * - Writes src/data/cloudinary-images.json, which the site's image loader reads to serve each
 *   synced image from Cloudinary (anything not synced keeps loading from public/), and
 *   scripts/cloudinary-state.json, its record of what was uploaded.
 *
 * Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (from .env.local or the
 * environment) and optionally CLOUDINARY_UPLOAD_FOLDER (default "hugs-and-gifts").
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const ROOT = process.cwd();
const PUBLIC = join(ROOT, "public");
// what the site reads (image → version), and the sync's own record (with content hashes)
const MANIFEST = join(ROOT, "src", "data", "cloudinary-images.json");
const STATE = join(ROOT, "scripts", "cloudinary-state.json");
const IMAGE = /\.(webp|jpe?g|png|gif|avif)$/i;
const DRY = process.argv.includes("--dry");

// env: .env.local first, the real environment wins
const env = { ...readEnvFile(join(ROOT, ".env.local")), ...process.env };
const cloud = env.CLOUDINARY_CLOUD_NAME;
const key = env.CLOUDINARY_API_KEY;
const secret = env.CLOUDINARY_API_SECRET;
if (!cloud || !key || !secret) {
  console.log("Cloudinary isn't set up (CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET) — skipping the image sync.");
  process.exit(0);
}
const base = (env.CLOUDINARY_UPLOAD_FOLDER || "hugs-and-gifts").replace(/^\/+|\/+$/g, "");
const prefix = `${base}/site`;
const auth = "Basic " + Buffer.from(`${key}:${secret}`).toString("base64");
const api = `https://api.cloudinary.com/v1_1/${cloud}`;

function readEnvFile(file) {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter((l) => /^[A-Z0-9_]+=/.test(l))
      .map((l) => {
        const i = l.indexOf("=");
        return [l.slice(0, i), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
      }),
  );
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const sign = (params) =>
  createHash("sha1")
    .update(
      Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join("&") + secret,
    )
    .digest("hex");

async function upload(file, publicId) {
  const folder = publicId.split("/").slice(0, -1).join("/");
  const params = { asset_folder: folder, invalidate: "true", overwrite: "true", public_id: publicId, timestamp: String(Math.floor(Date.now() / 1000)) };
  const form = new FormData();
  form.append("file", new Blob([readFileSync(file)]), file.split(sep).pop());
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append("api_key", key);
  form.append("signature", sign(params));
  const res = await fetch(`${api}/image/upload`, { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(`${publicId}: ${data?.error?.message ?? res.status}`);
  return data;
}

/** every image Cloudinary holds under <folder>/site/ */
async function listRemote() {
  const out = [];
  let cursor;
  do {
    const url = new URL(`${api}/resources/image/upload`);
    url.searchParams.set("prefix", `${prefix}/`);
    url.searchParams.set("max_results", "500");
    if (cursor) url.searchParams.set("next_cursor", cursor);
    const res = await fetch(url, { headers: { Authorization: auth } });
    const data = await res.json();
    if (!res.ok) throw new Error(`Listing Cloudinary failed: ${data?.error?.message ?? res.status}`);
    out.push(...data.resources.map((r) => r.public_id));
    cursor = data.next_cursor;
  } while (cursor);
  return out;
}

async function destroy(ids) {
  for (let i = 0; i < ids.length; i += 100) {
    const url = new URL(`${api}/resources/image/upload`);
    for (const id of ids.slice(i, i + 100)) url.searchParams.append("public_ids[]", id);
    url.searchParams.set("invalidate", "true");
    const res = await fetch(url, { method: "DELETE", headers: { Authorization: auth } });
    if (!res.ok) throw new Error(`Deleting from Cloudinary failed: ${(await res.json())?.error?.message ?? res.status}`);
  }
}

/** sub-folders of a Cloudinary folder, recursively */
async function listFolders(path) {
  const res = await fetch(`${api}/folders/${path.split("/").map(encodeURIComponent).join("/")}?max_results=500`, { headers: { Authorization: auth } });
  if (res.status === 404) return [];
  const data = await res.json();
  if (!res.ok) return [];
  const subs = data.folders.map((f) => f.path);
  return [...subs, ...(await Promise.all(subs.map(listFolders))).flat()];
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

const OLD = join(ROOT, "src", "data", "cloudinary-manifest.json"); // earlier name of the record
const manifest = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : existsSync(OLD) ? JSON.parse(readFileSync(OLD, "utf8")) : { files: {} };
const local = walk(PUBLIC)
  .filter((f) => IMAGE.test(f))
  .map((file) => {
    const rel = relative(PUBLIC, file).split(sep).join("/");
    return { file, src: `/${rel}`, publicId: `${prefix}/${rel.slice(0, -extname(rel).length)}`, hash: createHash("sha1").update(readFileSync(file)).digest("hex") };
  });

console.log(`Cloudinary sync → ${cloud}/${prefix}${DRY ? "  (dry run)" : ""}`);
const remote = new Set(await listRemote());
const localIds = new Set(local.map((l) => l.publicId));
const toUpload = local.filter((l) => manifest.files[l.src]?.hash !== l.hash || !remote.has(l.publicId));
const toDelete = [...remote].filter((id) => !localIds.has(id));
console.log(`  ${local.length} images here · ${remote.size} in Cloudinary · ${toUpload.length} to upload · ${toDelete.length} to delete`);

if (DRY) {
  toUpload.slice(0, 20).forEach((l) => console.log("  + " + l.src));
  toDelete.slice(0, 20).forEach((id) => console.log("  − " + id));
  process.exit(0);
}

const files = {};
for (const l of local) if (manifest.files[l.src] && remote.has(l.publicId)) files[l.src] = manifest.files[l.src];
let done = 0;
const failed = [];
await pool(toUpload, 6, async (l) => {
  try {
    const r = await upload(l.file, l.publicId);
    files[l.src] = { id: r.public_id, v: r.version, hash: l.hash };
  } catch (e) {
    failed.push(e.message);
  }
  if (++done % 25 === 0 || done === toUpload.length) console.log(`  uploaded ${done}/${toUpload.length}`);
});

if (toDelete.length) {
  await destroy(toDelete);
  console.log(`  deleted ${toDelete.length} image(s) that are no longer in public/`);
}

// folders under <folder>/site that no longer hold anything locally
const localFolders = new Set(local.flatMap((l) => l.publicId.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"))));
const remoteFolders = (await listFolders(prefix)).sort((a, b) => b.length - a.length); // deepest first
for (const f of remoteFolders) {
  if (localFolders.has(f)) continue;
  const res = await fetch(`${api}/folders/${f.split("/").map(encodeURIComponent).join("/")}`, { method: "DELETE", headers: { Authorization: auth } });
  if (res.ok) console.log(`  removed empty folder ${f}`);
}

const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(STATE, JSON.stringify({ cloud, folder: prefix, files: sorted }, null, 1) + "\n");
// the site only needs each image's version: its Cloudinary id is the folder + the path
writeFileSync(MANIFEST, JSON.stringify({ cloud, folder: prefix, v: Object.fromEntries(Object.entries(sorted).map(([src, e]) => [src, e.v])) }) + "\n");
console.log(`  manifest: ${Object.keys(sorted).length} images served from Cloudinary`);
if (failed.length) {
  console.log(`  ${failed.length} upload(s) failed (they keep loading from public/):`);
  failed.slice(0, 10).forEach((m) => console.log("    " + m));
  process.exitCode = 1;
}
