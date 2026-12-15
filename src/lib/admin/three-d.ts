/** what 3D a product shows on the site, in words the dashboard can show */
import { hasFinishes } from "@/data/finishes";
import { MODEL_CHOICES, profileFor } from "@/data/product-profiles";
import type { Product } from "@/data/types";

export function threeDOf(p: Product): { on: boolean; label: string; auto: boolean } {
  const pr = profileFor(p);
  if (hasFinishes(p) && p.view3d?.enabled !== false && !p.view3d?.model) return { on: true, label: "Wall print (customer picks the finish)", auto: true };
  if (!pr.views.includes("3d") || !pr.model3d) return { on: false, label: "Off", auto: !p.view3d };
  const choice = MODEL_CHOICES.find((c) => c.id === pr.model3d && (!c.look || c.look === pr.look)) ?? MODEL_CHOICES.find((c) => c.id === pr.model3d);
  return { on: true, label: choice?.label ?? pr.model3d, auto: !p.view3d?.model };
}

/** the model the product would get automatically (ignoring any dashboard choice) */
export function autoModelOf(p: Product) {
  return threeDOf({ ...p, view3d: undefined });
}
