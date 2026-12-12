"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { getCategory } from "@/data/categories";
import type { Product } from "@/data/types";
import { deleteRow, getRow, upsertRow, type ProductStatus } from "@/lib/admin/db";
import { getAdminProduct, isBuiltIn } from "@/lib/admin/products";
import { ADMIN_COOKIE, SESSION_HOURS, createSession, verifySession } from "@/lib/admin/session";
import { CATALOG_TAG } from "@/lib/catalog";
import { baseFolder, cloudinaryConfigured, destroyFolder, destroyImages, publicIdFromUrl, signedUpload } from "@/lib/cloudinary-server";

/** every action checks the session itself (the proxy only guards page loads) */
async function requireAdmin() {
  const jar = await cookies();
  if (!(await verifySession(jar.get(ADMIN_COOKIE)?.value))) throw new Error("Your session has ended. Please sign in again.");
}

/* ───────────── sign in / out ───────────── */

export async function login(_prev: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { error: "Set ADMIN_PASSWORD in .env.local to turn the dashboard on." };
  const given = String(form.get("password") ?? "");
  // constant-time compare, and a short pause on a wrong guess to slow down guessing
  let diff = given.length ^ expected.length;
  for (let i = 0; i < Math.max(given.length, expected.length); i++) diff |= (given.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  if (diff !== 0) {
    await new Promise((r) => setTimeout(r, 700));
    return { error: "That password isn't right." };
  }
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, await createSession(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_HOURS * 3600 });
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

/* ───────────── products ───────────── */

export type SaveResult = { ok: true; slug: string } | { ok: false; error: string };

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);

/** what a saved product must have; returns the first problem, if any */
function problem(p: Product, status: ProductStatus) {
  if (!p.name.trim()) return "Give the product a name.";
  if (!getCategory(p.category)) return "Choose a category.";
  if (!p.type.trim()) return "Give the product a type (e.g. Mug, Photo Frame).";
  if (!p.sizes.length) return "Add at least one size with a price.";
  for (const s of p.sizes) {
    if (!s.label.trim()) return "Every size needs a name.";
    if (!(s.price > 0)) return `Give "${s.label}" a price.`;
    if (!(s.widthIn > 0 && s.heightIn > 0)) return `Give "${s.label}" its print width and height.`;
    if (s.mrp !== undefined && s.mrp > 0 && s.mrp < s.price) return `The original price of "${s.label}" is lower than its price.`;
  }
  if (status === "published" && !p.images.length) return "Add at least one photo before publishing (or save as a draft).";
  return undefined;
}

export async function saveProduct(input: { product: Product; status: ProductStatus; originalSlug?: string }): Promise<SaveResult> {
  try {
    await requireAdmin();
    const p = { ...input.product };
    p.name = p.name.trim();
    p.slug = input.originalSlug ?? (slugify(p.slug || p.name) || `product-${Date.now().toString(36)}`);
    p.id = p.id || `D${Date.now().toString(36).toUpperCase()}`;
    p.sizes = p.sizes.map((s) => ({ ...s, id: s.id || slugify(s.label) || `size-${Math.random().toString(36).slice(2, 6)}` }));
    const issue = problem(p, input.status);
    if (issue) return { ok: false, error: issue };
    // a new product's address must be free
    if (!input.originalSlug && (isBuiltIn(p.slug) || (await getRow(p.slug)))) return { ok: false, error: `A product at /product/${p.slug} already exists. Change the name or the web address.` };
    // photos removed while editing are deleted from Cloudinary too
    const before = input.originalSlug ? await getAdminProduct(input.originalSlug) : undefined;
    if (before) {
      const removed = before.product.images.filter((u) => !p.images.includes(u));
      await destroyImages(removed.map(publicIdFromUrl).filter((x): x is string => !!x));
    }
    await upsertRow({ slug: p.slug, data: p, status: input.status, built_in: isBuiltIn(p.slug) });
    updateTag(CATALOG_TAG);
    return { ok: true, slug: p.slug };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function setStatus(slug: string, status: ProductStatus): Promise<SaveResult> {
  try {
    await requireAdmin();
    const item = await getAdminProduct(slug);
    if (!item) return { ok: false, error: "That product no longer exists." };
    if (status === "published" && !item.product.images.length) return { ok: false, error: "Add a photo before publishing." };
    await upsertRow({ slug, data: item.product, status, built_in: isBuiltIn(slug) });
    updateTag(CATALOG_TAG);
    return { ok: true, slug };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/**
 * Deletes a dashboard product and its photos (from Cloudinary too). Built-in products live in the
 * code, so "deleting" one hides it from the site instead (it can be restored).
 */
export async function deleteProduct(slug: string): Promise<SaveResult> {
  try {
    await requireAdmin();
    const item = await getAdminProduct(slug);
    if (!item) return { ok: false, error: "That product no longer exists." };
    if (isBuiltIn(slug)) {
      await upsertRow({ slug, data: item.product, status: "hidden", built_in: true });
    } else {
      await destroyImages(item.product.images.map(publicIdFromUrl).filter((x): x is string => !!x));
      await destroyFolder(`${baseFolder()}/products/${slug}`);
      await deleteRow(slug);
    }
    updateTag(CATALOG_TAG);
    return { ok: true, slug };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/** puts a built-in product back exactly as it is in the code */
export async function restoreBuiltIn(slug: string): Promise<SaveResult> {
  try {
    await requireAdmin();
    if (!isBuiltIn(slug)) return { ok: false, error: "Only built-in products can be restored." };
    const item = await getAdminProduct(slug);
    // photos added in the dashboard go too
    if (item) await destroyImages(item.product.images.map(publicIdFromUrl).filter((x): x is string => !!x));
    await deleteRow(slug);
    updateTag(CATALOG_TAG);
    return { ok: true, slug };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/* ───────────── photos ───────────── */

/** a one-time signature for uploading a product photo straight to Cloudinary */
export async function signPhotoUpload(slugHint: string) {
  await requireAdmin();
  if (!cloudinaryConfigured()) throw new Error("Cloudinary isn't set up (CLOUDINARY_* in .env.local).");
  const folder = `${baseFolder()}/products/${slugify(slugHint) || "new"}`;
  return signedUpload(folder);
}

/** deletes a photo that was uploaded but not kept (e.g. the editor was closed without saving) */
export async function discardPhoto(url: string) {
  await requireAdmin();
  const id = publicIdFromUrl(url);
  if (id?.startsWith(`${baseFolder()}/products/`)) await destroyImages([id]);
}
