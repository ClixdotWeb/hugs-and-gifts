import type { Product } from "./types";

/**
 * "Product details" rows for the product page: what each part of the product is and why it's good,
 * written per kind of product (the reference store explains its pencils, pens, magnets, frames and
 * lamps this way). Each row is shown with one of the product's own photos.
 */
export interface DetailRow {
  title: string;
  text: string;
}

const PENCILS: DetailRow[] = [
  { title: "Smooth & dark", text: "High-quality HB graphite that writes dark and smooth, with just the right pressure for neat handwriting." },
  { title: "Matte finish for grip", text: "A soft matte barrel that doesn't slip in small hands, even through a long exam." },
  { title: "Name on every pencil", text: "Each pencil is printed with the name you choose, in bold letters that don't rub off, so nothing goes missing at school." },
  { title: "Eraser tip & gift box", text: "Every pencil has an eraser tip, and the pack comes in a printed box that's ready for return gifts." },
];

const PENS: DetailRow[] = [
  { title: "Metal body, glossy finish", text: "A weighted metal barrel with a smooth finish that looks smart and sits comfortably in the hand." },
  { title: "Ball point pen", text: "Smooth, reliable blue ink with a medium line that writes clearly and consistently, and refills when it runs out." },
  { title: "Laser engraving", text: "The name or message is laser-engraved into the barrel, so it never fades or wears away." },
  { title: "Gift box included", text: "Arrives in a presentation box, ready to hand over to a teacher, colleague or client." },
];

const MAGNETS: DetailRow[] = [
  { title: "Print quality", text: "Variable-dot printing with pigment inks gives sharp, true-colour photos with no banding or streaks." },
  { title: "Strong magnets", text: "Full-back magnets hold firmly to any fridge or magnetic surface, so your favourite moments stay where you put them." },
  { title: "Glossy & scratch-resistant", text: "A glossy laminated face keeps colours bright and wipes clean after kitchen splashes." },
];

const FRAMES: DetailRow[] = [
  { title: "Glossy lamination", text: "A bright, reflective finish that makes colours pop and guards against scratches and moisture. Easy to wipe clean." },
  { title: "Strong hanging clamp", text: "A sturdy metal clamp on the back holds the frame firmly on the wall without bending or loosening." },
  { title: "Sharp, true-colour print", text: "Printed on premium photo paper at high resolution, then checked by hand before it's framed." },
];

const ACRYLIC: DetailRow[] = [
  { title: "Crystal-clear acrylic", text: "Your photo is printed behind thick, glass-clear acrylic for depth and a glossy, gallery finish." },
  { title: "UV-printed, fade-resistant", text: "UV-cured inks keep colours vivid for years, even in a bright room." },
  { title: "Ready to display", text: "Comes with steel standoffs or a stand, so it's ready to hang or set out the day it arrives." },
];

const CANVAS: DetailRow[] = [
  { title: "Museum-grade canvas", text: "A cotton-blend canvas with a gentle weave that gives photos a soft, painterly look." },
  { title: "Gallery wrap", text: "The image wraps around a solid wooden frame, so the edges look finished with no frame needed." },
  { title: "Ready to hang", text: "Hooks are fitted on the back, so it goes straight up on the wall." },
];

const MUGS: DetailRow[] = [
  { title: "Ceramic, gloss finish", text: "A sturdy 11 oz ceramic mug with a glossy glaze that makes your photo shine." },
  { title: "Wrap-around print", text: "Your design is printed across the body of the mug, so it looks good from every side." },
  { title: "Microwave & dishwasher safe", text: "The print is baked in, so it survives everyday use, washing and reheating." },
];

const CASES: DetailRow[] = [
  { title: "Made for your phone", text: "Cut for your exact model, with easy access to every port, button and camera." },
  { title: "Edge-to-edge print", text: "Your photo covers the whole back in rich, fade-resistant colour." },
  { title: "Raised camera lip", text: "A raised edge around the cameras keeps the lenses off the table." },
];

const LAMPS: DetailRow[] = [
  { title: "Where light meets memories", text: "Your photo glows softly on an acrylic panel, adding a warm, modern light to any room." },
  { title: "Simple, safe lighting", text: "Low-heat LED lighting that's safe to leave on as a night light." },
  { title: "Made to gift", text: "Packed in a gift box, ready for birthdays and anniversaries." },
];

const BOOKS: DetailRow[] = [
  { title: "Ultra-HD print", text: "Crisp detail and true colour on every page, printed on premium photo paper." },
  { title: "Free glossy lamination", text: "The cover and inside pages are laminated, so they resist fingerprints and spills." },
  { title: "Built to last", text: "A hard cover and strong binding keep your book looking new for years." },
];

const APPAREL: DetailRow[] = [
  { title: "Soft, breathable cotton", text: "Comfortable everyday fabric that keeps its shape wash after wash." },
  { title: "Vivid, wash-safe print", text: "Direct-to-garment printing sinks into the fabric, so it stays soft and bright." },
  { title: "Your size, your colour", text: "Choose from a range of colours and sizes, with a size chart to help." },
];

const KEYCHAINS: DetailRow[] = [
  { title: "Printed both sides", text: "Your photo is printed on the front and back, so it always faces the right way." },
  { title: "Tough & glossy", text: "A scratch-resistant finish that keeps the photo bright in a pocket or bag." },
  { title: "Steel ring & chain", text: "A strong steel ring that holds your keys securely." },
];

const STATIONERY: DetailRow[] = [
  { title: "Your details, printed sharp", text: "Your logo, name and details are laser-printed crisply on every page." },
  { title: "Numbered & carbonless", text: "Books are serially numbered, with carbonless copies for your records." },
  { title: "Quality paper", text: "Smooth paper that takes pen ink cleanly, in a sturdy, well-bound pad." },
];

const ORNAMENTS: DetailRow[] = [
  { title: "Printed both sides", text: "Your photo is printed on the front and back, so it looks right from every side of the tree." },
  { title: "Smooth wooden tag", text: "A sturdy wooden ornament with rounded edges and a soft sheen." },
  { title: "Satin ribbon", text: "Comes with a satin ribbon in red, green or gold, ready to hang the day it arrives." },
];

const CALENDARS: DetailRow[] = [
  { title: "A photo for every month", text: "Twelve of your favourite photos, one for each month, so the year turns with your memories." },
  { title: "Your special dates", text: "Birthdays and anniversaries you add are printed on the right days, so nobody's forgotten." },
  { title: "Thick, smooth paper", text: "Printed on sturdy satin paper and wire-bound, so it flips cleanly all year." },
];

const GENERIC: DetailRow[] = [
  { title: "Printed with care", text: "Sharp, true-colour printing on premium materials, checked by hand before it's packed." },
  { title: "Made to last", text: "Durable finishes that keep your photo looking bright for years." },
  { title: "Gift-ready", text: "Packed safely and ready to give, with free shipping and easy returns." },
];

export function detailsFor(p: Product): DetailRow[] {
  const s = p.slug;
  const m = p.personalisation.mockup;
  if (s.includes("pencil")) return PENCILS;
  if (p.type === "Name Pen") return PENS;
  if (s.includes("magnet")) return MAGNETS;
  if (s.includes("ornament")) return ORNAMENTS;
  if (p.type === "Calendar") return CALENDARS;
  if (m === "phone") return CASES;
  if (m === "mug") return s.includes("bottle") || s.includes("sipper") ? [{ title: "Double-wall steel", text: "Keeps drinks cold for hours and hot for longer, without sweating." }, ...MUGS.slice(1)] : MUGS;
  if (m === "frame") return FRAMES;
  if (m === "acrylic") return ACRYLIC;
  if (m === "canvas") return CANVAS;
  if (m === "lamp") return LAMPS;
  if (m === "album") return BOOKS;
  if (m === "tshirt") return APPAREL;
  if (m === "keychain") return KEYCHAINS;
  if (p.type === "Stationery") return STATIONERY;
  return GENERIC;
}
