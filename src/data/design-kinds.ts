/**
 * What a customer can make on a product: one photo, a collage, a calendar (a photo with a month
 * printed under it) or a message (words only). The same four choices as the Story Panel mug's
 * panels, offered on every product that takes photos. The shop picks which ones each product offers
 * in the dashboard; until it does, each kind of product gets sensible ones (below).
 */
import type { DesignKind, MockupKind, PhotoSlot } from "./types";

export const DESIGN_KINDS: { id: DesignKind; label: string; text: string }[] = [
  { id: "photo", label: "Photo", text: "One favourite photo" },
  { id: "collage", label: "Collage", text: "2 to 4 photos together" },
  { id: "calendar", label: "Calendar", text: "Photo with a month" },
  { id: "message", label: "Message", text: "Quote or own words" },
];

/** products a printed calendar doesn't suit, whatever their preview shape */
const NO_CALENDAR = /clock|name ?plate|phone|writing|cutout|magnet|car|key ?chain|keyring|bottle|pen|wallet|slip/i;
/** flat prints with room for a month grid */
const CALENDAR_MOCKUPS: MockupKind[] = ["frame", "acrylic", "canvas", "lamp", "plain", "card", "cushion", "album"];

interface Designable {
  name?: string;
  type?: string;
  personalisation: { photoSlots: PhotoSlot[]; mockup: MockupKind; designs?: DesignKind[] };
}

/** the kinds this product can carry at all (the shop can only offer these) */
export function possibleDesigns(p: Designable): DesignKind[] {
  if (!p.personalisation.photoSlots.length) return [];
  const calendar = CALENDAR_MOCKUPS.includes(p.personalisation.mockup) && !NO_CALENDAR.test(`${p.type ?? ""} ${p.name ?? ""}`);
  return DESIGN_KINDS.map((k) => k.id).filter((k) => k !== "calendar" || calendar);
}

/**
 * What customers can make on this product, in order: the first one is what the designer opens on.
 * Name-only products (no photo spaces) have their own name designer and get none.
 */
export function designsFor(p: Designable): DesignKind[] {
  const possible = possibleDesigns(p);
  if (!possible.length) return [];
  const chosen = p.personalisation.designs?.filter((k) => possible.includes(k));
  if (chosen?.length) return chosen;
  // a collage product opens on its collage; everything else on one photo
  const collageFirst = p.personalisation.photoSlots.length > 1;
  return collageFirst ? ["collage", ...possible.filter((k) => k !== "collage")] : possible;
}
