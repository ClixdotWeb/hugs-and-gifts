import type { FinishId } from "@/data/finishes";
import { mugColours, type ProductProfile } from "@/data/product-profiles";
import type { ProductModel } from "./Viewer3D";

/** a solid colour from a swatch value (a hex, or the first stop of a gradient) */
const solid = (c?: string) => (c ? (c.startsWith("#") ? c : c.match(/#[0-9a-f]{6}/i)?.[0]) : undefined);

/**
 * What the 3D viewer should build for a product and the options chosen: the wall finish or product
 * model, its build ("sipper", "glass"…), colours, and the chosen option ids (hands, frame, finish…).
 */
export function viewerLook(profile: ProductProfile, options: Record<string, string>, finishId?: FinishId) {
  const ids = Object.fromEntries(profile.options.map((g) => [g.id, options[g.id] ?? g.defaultId]));
  const hexOf = (group: string) => solid(profile.options.find((g) => g.id === group)?.choices.find((c) => c.id === ids[group])?.hex);
  const m = profile.model3d;
  const finish: FinishId | undefined = finishId ?? (m === "acrylic" || m === "canvas" ? m : undefined);
  const model = m && m !== "acrylic" && m !== "canvas" ? (m as ProductModel) : undefined;
  if (model === "mug") return { finish, model, ids, variant: profile.look, ...mugColours(profile, options) };
  return { finish, model, ids, variant: profile.look, body: hexOf("colour"), tint: hexOf("hands") };
}
