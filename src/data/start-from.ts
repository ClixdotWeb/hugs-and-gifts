/**
 * Setting a new product up like one of the shop's products: its kind, photo layout, sizes (prices
 * left for the shop owner), 3D model, and its designer and choices (basedOn). Shared by the
 * dashboard's "Kind of product" / "Start from" choices and by "Create a product with this model".
 */
import { MODEL_CHOICES, profileFor, suggestModel } from "./product-profiles";
import { hasFinishes } from "./finishes";
import { modelReference } from "./model-reference";
import { products } from "./products";
import { typeCatalog, typeInfo } from "./type-catalog";
import type { Product } from "./types";

export function likeProduct(x: Product, tpl: Product, category: string, subcategory: string): Product {
  const pr = profileFor(tpl);
  const untouched = x.sizes.every((z) => !z.price);
  // the model the real product shows, so the new one looks the same in 3D
  const view3d: Product["view3d"] =
    hasFinishes(tpl) && !tpl.view3d
      ? undefined
      : pr.views.includes("3d") && pr.model3d
        ? { enabled: true, model: pr.model3d, look: pr.look }
        : (() => {
            const g = suggestModel(tpl);
            return g ? { enabled: true, model: g.model, look: g.look } : { enabled: false };
          })();
  return {
    ...x,
    type: tpl.type,
    basedOn: tpl.slug,
    disabledOptions: undefined,
    category,
    subcategory,
    personalisation: { ...tpl.personalisation, photoSlots: tpl.personalisation.photoSlots.map((z) => ({ ...z })) },
    sizes: untouched ? tpl.sizes.map((z) => ({ ...z, price: 0, mrp: undefined })) : x.sizes,
    unit: tpl.unit,
    packSize: tpl.packSize,
    maxQuantity: tpl.maxQuantity,
    dispatchDays: tpl.dispatchDays,
    view3d,
  };
}

/**
 * A new product set up for a 3D model ("mug|straight", from the 3D models page): like the shop's
 * product that already uses it, or the kind of product it's named after, or just the model with a
 * size that suits it.
 */
export function productForModel(blank: Product, key: string): Product {
  const [model, look = ""] = key.split("|");
  const choice = MODEL_CHOICES.find((m) => m.id === model && (m.look ?? "") === look) ?? MODEL_CHOICES.find((m) => m.id === model);
  if (!choice) return blank;
  const view3d: Product["view3d"] = { enabled: true, model: choice.id, look: choice.look };
  // a product in the shop that already shows this model
  const user = products.find((p) => {
    const pr = profileFor(p);
    return pr.views.includes("3d") && pr.model3d === choice.id && (!choice.look || !pr.look || pr.look === choice.look);
  });
  if (user) {
    // where that kind of product usually lives (a plain mug in Photo Mugs, not with the magic mugs)
    const home = typeInfo(user.type);
    return { ...likeProduct(blank, user, home?.category ?? user.category, home?.subcategory ?? user.subcategory), view3d };
  }
  // the kind of product the model is named after ("Phone grip" → Phone Grip, "Car sun shade" → Sun Shade)
  const label = choice.label.toLowerCase();
  const info =
    typeInfo(choice.label) ??
    typeCatalog()
      .filter((t) => label.includes(t.type.toLowerCase()))
      .sort((a, b) => b.type.length - a.type.length)[0];
  if (info) return { ...likeProduct(blank, info.template, info.category, info.subcategory), view3d };
  // just the model, at a print size that suits it
  const ref = modelReference(choice.id, choice.look);
  return {
    ...blank,
    type: choice.label,
    view3d,
    sizes: ref ? [{ id: "", label: `${ref.w} x ${ref.h} in`, widthIn: ref.w, heightIn: ref.h, price: 0 }] : blank.sizes,
    personalisation: ref?.slots ? { ...blank.personalisation, photoSlots: ref.slots.map((z) => ({ ...z })) } : blank.personalisation,
  };
}
