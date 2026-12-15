"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin/guard";
import { SECTIONS, SETTINGS_FORMS, type FieldDef, type SectionKey, type SettingsKey } from "@/lib/admin/sections";
import { deleteRecord, getRecord, newId, putRecord } from "@/lib/admin/store";
import { baseFolder, cloudinaryConfigured, destroyImages, publicIdFromUrl, signedUpload } from "@/lib/cloudinary-server";
import { STORE_CONFIG_TAG } from "@/lib/store-config";
import { loadSampleData, removeSampleData } from "@/lib/admin/sample-data";

export type RecordResult = { ok: true; id: string } | { ok: false; error: string };
type Data = Record<string, unknown>;

/** keeps only the section's fields, each turned into its proper type */
function clean(fields: FieldDef[], input: Data): { data: Data; error?: string } {
  const data: Data = {};
  for (const f of fields) {
    const v = input[f.key];
    switch (f.type) {
      case "toggle":
        data[f.key] = v === true || v === "true" || v === "on";
        break;
      case "number":
      case "money":
      case "rating": {
        if (v === "" || v === undefined || v === null) break;
        const n = Number(v);
        if (!Number.isFinite(n)) return { data, error: `${f.label} must be a number.` };
        if (n < 0) return { data, error: `${f.label} can't be below zero.` };
        data[f.key] = f.type === "rating" ? Math.min(5, Math.max(1, Math.round(n))) : n;
        break;
      }
      case "date": {
        const s = String(v ?? "").trim();
        if (s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) return { data, error: `${f.label} isn't a valid date.` };
        if (s) data[f.key] = s;
        break;
      }
      case "select": {
        const s = String(v ?? "");
        if (s && f.options && !f.options.some((o) => o.value === s)) return { data, error: `Choose a ${f.label.toLowerCase()}.` };
        if (s) data[f.key] = s;
        break;
      }
      case "image": {
        const s = String(v ?? "").trim();
        if (s && !/^(https:\/\/|\/)/.test(s)) return { data, error: `${f.label} must be an uploaded image or a web address.` };
        if (s) data[f.key] = s;
        break;
      }
      case "email": {
        const s = String(v ?? "").trim();
        if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { data, error: `${f.label} isn't a valid email.` };
        if (s) data[f.key] = s;
        break;
      }
      default: {
        const s = String(v ?? "").trim().slice(0, f.type === "textarea" ? 5000 : 500);
        if (s) data[f.key] = s;
      }
    }
    if (f.required && (data[f.key] === undefined || data[f.key] === "")) return { data, error: `Fill in ${f.label.toLowerCase()}.` };
  }
  return { data };
}

const code = (n = 8) => newId().toUpperCase().slice(0, n);

export async function saveRecord(section: SectionKey, oldId: string | null, input: Data): Promise<RecordResult> {
  try {
    await requireAdmin();
    const def = SECTIONS[section];
    if (!def) return { ok: false, error: "Unknown section." };
    const { data, error } = clean(def.fields, input);
    if (error) return { ok: false, error };

    // section rules
    if (section === "gift_cards") {
      if (!data.code) data.code = `GIFT-${code(4)}-${code(4)}`;
      if (data.balance === undefined) data.balance = data.amount;
      if (Number(data.balance) > Number(data.amount)) return { ok: false, error: "The balance can't be more than the card's value." };
    }
    if (section === "coupons") {
      if (data.kind === "percent" && !(Number(data.value) > 0 && Number(data.value) <= 100)) return { ok: false, error: "A % off coupon needs a discount between 1 and 100." };
      if (data.kind === "flat" && !(Number(data.value) > 0)) return { ok: false, error: "Give the ₹ off amount." };
      if (data.kind === "shipping") data.value = 0;
    }
    if (section === "banners" && data.startsAt && data.endsAt && String(data.endsAt) < String(data.startsAt)) return { ok: false, error: "The end date is before the start date." };

    let id: string;
    if ("idField" in def && def.idField) {
      let v = String(data[def.idField] ?? "").trim();
      v = def.idCase === "upper" ? v.toUpperCase().replace(/\s+/g, "") : def.idCase === "lower" ? v.toLowerCase() : v;
      if (!/^[A-Za-z0-9@._+-]{2,80}$/.test(v)) return { ok: false, error: `That ${def.fields.find((f) => f.key === def.idField)?.label.toLowerCase()} can only use letters, numbers and - _ . @` };
      data[def.idField] = v;
      id = v;
      if (id !== oldId && (await getRecord(def.collection, id))) return { ok: false, error: `${v} already exists.` };
    } else id = oldId ?? newId(section === "proofs" ? "p" : "");

    const before = oldId ? await getRecord(def.collection, oldId) : undefined;
    await putRecord(def.collection, id, data, before?.created_at);
    if (oldId && oldId !== id) await deleteRecord(def.collection, oldId);
    if ("affectsStore" in def && def.affectsStore) updateTag(STORE_CONFIG_TAG);
    if (section === "reviews") updateTag("reviews");
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function removeRecord(section: SectionKey, id: string): Promise<RecordResult> {
  try {
    await requireAdmin();
    const def = SECTIONS[section];
    if (!def) return { ok: false, error: "Unknown section." };
    await deleteRecord(def.collection, id);
    if (section === "coupons") await putRecord("_meta", "seeded:coupons", { at: new Date().toISOString() });
    if ("affectsStore" in def && def.affectsStore) updateTag(STORE_CONFIG_TAG);
    if (section === "reviews") updateTag("reviews");
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function saveSettings(key: SettingsKey, input: Data): Promise<RecordResult> {
  try {
    await requireAdmin();
    const form = SETTINGS_FORMS[key];
    if (!form) return { ok: false, error: "Unknown settings." };
    const { data, error } = clean(form.fields, input);
    if (error) return { ok: false, error };
    await putRecord("settings", key, data);
    updateTag(STORE_CONFIG_TAG);
    return { ok: true, id: key };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

const UPLOAD_FOLDERS = ["templates", "clipart", "addons", "proofs", "media", "banners"];

/** a one-time signature for uploading an image straight to Cloudinary */
export async function signAssetUpload(folder: string) {
  await requireAdmin();
  if (!cloudinaryConfigured()) throw new Error("Cloudinary isn't set up (CLOUDINARY_* in .env.local). Paste an image link instead.");
  if (!UPLOAD_FOLDERS.includes(folder)) throw new Error("Unknown upload folder.");
  return signedUpload(`${baseFolder()}/library/${folder}`);
}

/* ───────────── media library ───────────── */

export async function addMedia(url: string, name: string): Promise<RecordResult> {
  try {
    await requireAdmin();
    if (!/^https:\/\//.test(url)) return { ok: false, error: "Not an uploaded image." };
    const id = newId("m");
    await putRecord("media", id, { url, name: name.slice(0, 200) });
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function removeMedia(id: string): Promise<RecordResult> {
  try {
    await requireAdmin();
    const rec = await getRecord<{ url: string }>("media", id);
    if (rec) {
      const pid = publicIdFromUrl(rec.data.url);
      if (pid?.startsWith(`${baseFolder()}/library/`)) await destroyImages([pid]);
    }
    await deleteRecord("media", id);
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

/* ───────────── sample data ───────────── */

export async function loadSamples(): Promise<RecordResult> {
  try {
    await requireAdmin();
    const n = await loadSampleData();
    updateTag(STORE_CONFIG_TAG);
    return { ok: true, id: String(n) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export async function removeSamples(): Promise<RecordResult> {
  try {
    await requireAdmin();
    const n = await removeSampleData();
    updateTag(STORE_CONFIG_TAG);
    updateTag("reviews");
    return { ok: true, id: String(n) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}
