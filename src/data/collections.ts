/**
 * Landing pages for the Popular Products tiles (/collections/<slug>), laid out like the reference
 * store's category pages: banner, what it is, why you'll love it, how to order, the products, FAQs.
 */
export type HighlightIcon = "sparkles" | "shield" | "droplet" | "palette" | "truck" | "gift" | "layers" | "pen";

export interface Collection {
  slug: string;
  title: string;
  /** short line under the title on the banner */
  tagline: string;
  /** perks shown as chips on the banner */
  perks: string[];
  /** banner image (our own product photo) */
  image: string;
  intro: { heading: string; text: string };
  highlights: { icon: HighlightIcon; title: string; text: string }[];
  steps: [string, string, string];
  /** first one is the main product the banner button opens */
  products: string[];
  faqs: { q: string; a: string }[];
  /** mobile cases: the brand → model finder */
  phoneFinder?: boolean;
  /** "Buy more, save more" price cards for the main product */
  tiers?: boolean;
  /** shapes the main product comes in, shown with sample photos */
  shapes?: ("square" | "circle" | "heart")[];
  /** the main product's photo-by-photo product details */
  details?: boolean;
  /** the main product's own buying section (gallery, options, add to cart) on this page */
  buyBox?: boolean;
  /** open straight on the buying section, without the banner */
  noBanner?: boolean;
}

export const COLLECTIONS: Collection[] = [
  {
    slug: "photo-albums",
    title: "Photo Albums",
    tagline: "From occasions to vacations, keep your memories in a book you'll open again and again.",
    perks: ["Hard cover", "Free glossy lamination", "Premium photo paper"],
    image: "/placeholders/hardcover-photo-book-1.webp",
    intro: { heading: "Turn your favourite photos into a beautiful album", text: "Upload your photos, pick a size and a cover, and we print, bind and laminate it by hand. Add pages as your story grows: 24 are included and each extra page is ₹30." },
    highlights: [
      { icon: "sparkles", title: "Ultra-HD print", text: "Crisp detail and true colour on every page." },
      { icon: "shield", title: "Fade-proof", text: "UV-resistant inks keep colours bright for years." },
      { icon: "droplet", title: "Spill-resistant", text: "Laminated pages wipe clean after little accidents." },
      { icon: "layers", title: "Lay-flat binding", text: "Photos stretch across both pages with no gap." },
    ],
    steps: ["Choose your album and size", "Upload as many photos as you like", "Preview, then add to cart"],
    products: ["hardcover-photo-book", "baby-milestone-album", "snapbook-mini-album", "softcover-travel-journal", "story-book-starring-you"],
    faqs: [
      { q: "How many pages can I add?", a: "24 pages are included. You can add more in steps of 4, up to 72 pages, at ₹30 a page." },
      { q: "Is the cover laminated?", a: "Yes. The cover and every inside page get a free glossy lamination." },
      { q: "Which paper options are there?", a: "Premium photo paper, or a matte art paper for a softer look." },
      { q: "How long does printing take?", a: "Albums are printed and bound in 2–3 working days, then shipped free." },
    ],
  },
  {
    slug: "name-pencils",
    title: "Name Pencils",
    tagline: "Smooth, dark HB pencils with your child's name printed on every one. Nothing goes missing at school.",
    perks: ["10 pencils a pack", "Name on every pencil", "Add many names at once"],
    image: "/placeholders/personalised-name-pencils-1.webp",
    intro: { heading: "Pencils that come home every day", text: "Type a name, pick black, natural wood or mixed colours, and choose how many packs. Ordering for siblings or the whole class? Add another name in the same order." },
    highlights: [
      { icon: "pen", title: "Smooth & dark", text: "HB graphite that writes cleanly and sharpens evenly." },
      { icon: "sparkles", title: "Name on every pencil", text: "Bold, clear print along each barrel." },
      { icon: "gift", title: "Gift-ready box", text: "Comes in a printed box, ready for return gifts." },
      { icon: "layers", title: "Bulk savings", text: "Buy more packs and the price per pack drops." },
    ],
    steps: ["Type each name", "Choose the finish and number of packs", "Add to cart"],
    products: ["personalised-name-pencils", "name-pen-keychain-set", "school-name-labels", "acrylic-writing-pad"],
    tiers: true,
    details: true,
    buyBox: true,
    noBanner: true,
    faqs: [
      { q: "How many pencils are in a pack?", a: "Each pack has 10 pencils with the same name. The Pack of 20 has 20." },
      { q: "Can I order different names together?", a: "Yes. Tap “Add another name” and choose the packs for each name." },
      { q: "How long can the name be?", a: "Up to 18 letters, so first names and short surnames fit comfortably." },
    ],
  },
  {
    slug: "mobile-cases",
    title: "Mobile Cases",
    tagline: "Make your phone case stand out: your photo, edge to edge, on a case made for your exact model.",
    perks: ["96 phone models", "Hard shell, glass or leather", "Free shipping"],
    image: "/placeholders/hard-shell-photo-phone-case-1.webp",
    intro: { heading: "A case made for your phone", text: "Find your phone below, choose hard shell, glossy glass or a leather flip case, and add your photo. Every case fits your model's camera and buttons exactly." },
    highlights: [
      { icon: "layers", title: "3 case types", text: "Slim hard shell, glossy glass back or leather flip." },
      { icon: "shield", title: "Print never peels", text: "If it does, we replace it or refund you." },
      { icon: "palette", title: "Your photo, your text", text: "Add names, dates or a message on top." },
      { icon: "truck", title: "Free, fast delivery", text: "Printed in 2 days and shipped free." },
    ],
    steps: ["Pick your brand and model", "Choose the case and add your photo", "Preview, then add to cart"],
    products: ["hard-shell-photo-phone-case", "glass-photo-phone-case", "leather-flip-phone-case", "photo-phone-grip", "photo-airpods-case", "acrylic-photo-phone-stand"],
    faqs: [
      { q: "What if my case gets dusty?", a: "Wash it with soapy water and wipe it with a soft cloth; it's good as new." },
      { q: "Does the print peel off?", a: "No. If it ever does, we replace the case or refund you." },
      { q: "Can I reach all the ports and buttons?", a: "Yes, every case is cut for your model's ports, buttons and cameras." },
      { q: "What finish do the cases have?", a: "Glass cases are glossy; hard shell and leather cases have a soft matte finish." },
      { q: "My phone isn't listed. What now?", a: "Message us on WhatsApp with the model and we'll tell you when it's available." },
    ],
    phoneFinder: true,
  },
  {
    slug: "fridge-magnets",
    title: "Fridge Magnets",
    tagline: "Moments that stick. One photo per magnet, in the shape you like, on glossy acrylic with a strong magnet.",
    perks: ["One photo per magnet", "Square, round or heart", "Strong magnets"],
    image: "/placeholders/acrylic-photo-fridge-magnet-1.webp",
    intro: { heading: "Little photos, big smiles", text: "Upload your favourite photos and we print each one on its own glossy acrylic magnet, cut to the shape you pick. Order a few, or one for every memory: the more you order, the less each one costs." },
    highlights: [
      { icon: "sparkles", title: "Sharp, bright print", text: "Pigment inks and variable-dot printing for true colour with no streaks." },
      { icon: "shield", title: "Strong hold", text: "Full-back magnets that stay put on any fridge or magnetic board." },
      { icon: "palette", title: "Your shape", text: "Square, round or heart, chosen magnet by magnet." },
      { icon: "gift", title: "Gift-ready", text: "Packed in a box that is ready to give." },
    ],
    steps: ["Upload your photos, one per magnet", "Pick the size and shape", "Add to cart"],
    products: ["acrylic-photo-fridge-magnet", "photo-fridge-magnets", "photo-coasters-set", "photo-christmas-ornament", "photo-luggage-tags"],
    faqs: [
      { q: "What sizes are the magnets?", a: "Acrylic magnets come in 2.5 inch and 3.5 inch. The set of 9 uses 2.5 inch square magnets." },
      { q: "Can each photo have a different shape?", a: "Yes. Add each magnet separately and choose square, round or heart for each one." },
      { q: "How many photos can I upload?", a: "As many as you like: one photo per magnet. Order 5 or more and each magnet costs less." },
      { q: "Can I adjust my photo?", a: "Yes. Zoom, move, rotate, brighten, or switch between fit and fill before you order." },
      { q: "What if I am not happy with my magnets?", a: "Tell us within 30 days and we will reprint them or refund you, no questions asked." },
    ],
    tiers: true,
    shapes: ["square", "circle", "heart"],
    details: true,
    buyBox: true,
  },
  {
    slug: "photo-gallery-set",
    title: "Photo Gallery Set",
    tagline: "Tell a story across your wall with a set of frames that hang together beautifully.",
    perks: ["Sets of 4 to 9", "Easy-hang layout", "Mix & match photos"],
    image: "/placeholders/gallery-wall-set-of-5-1.webp",
    intro: { heading: "A gallery wall, without the guesswork", text: "Pick a set, add a photo to each piece and we send everything with a layout guide, so your wall looks planned, not patched." },
    highlights: [
      { icon: "layers", title: "Matching set", text: "Frames and tiles made to sit together." },
      { icon: "sparkles", title: "Layout guide", text: "A paper template shows exactly where to hang each piece." },
      { icon: "shield", title: "No-damage options", text: "Stick-on tiles move without marking the wall." },
    ],
    steps: ["Choose your set", "Add a photo to each piece", "Hang it with our layout guide"],
    products: ["gallery-wall-set-of-5", "stick-on-photo-tiles", "nine-photo-memory-grid", "love-letters-photo-wall-art", "triptych-canvas-set"],
    faqs: [
      { q: "Do I need to drill?", a: "Framed sets come with hooks; stick-on tiles need no drilling at all." },
      { q: "Can every piece have a different photo?", a: "Yes, each frame or tile takes its own photo." },
    ],
  },
  {
    slug: "metal-name-pens",
    title: "Metal Name Pens",
    tagline: "A weighted metal pen, laser-engraved with a name or a message. It never wears off.",
    perks: ["Laser engraved", "Refillable ink", "Gift box"],
    image: "/placeholders/engraved-metal-name-pen-1.webp",
    intro: { heading: "A pen worth keeping", text: "Pick a colour, type the name or message, and we engrave it along the barrel. Popular for teachers, graduations and corporate gifting." },
    highlights: [
      { icon: "pen", title: "Smooth writing", text: "Refillable blue ink that glides." },
      { icon: "sparkles", title: "Laser engraved", text: "Crisp engraving that never fades." },
      { icon: "gift", title: "Gift box included", text: "Ready to hand over." },
      { icon: "layers", title: "Bulk pricing", text: "Order sets for teams and events." },
    ],
    steps: ["Pick the pen colour", "Type the name or message", "Add to cart"],
    products: ["engraved-metal-name-pen", "name-pen-keychain-set", "premium-metal-logo-keychain", "branded-notebook", "corporate-welcome-kit"],
    tiers: true,
    details: true,
    buyBox: true,
    noBanner: true,
    faqs: [
      { q: "How long can the engraving be?", a: "Up to 22 characters fit neatly along the barrel." },
      { q: "Can I order pens for a whole team?", a: "Yes: choose the Set of 5, or message us for bigger orders with different names." },
    ],
  },
];

export const getCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);
