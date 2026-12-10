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
  /** "Select canvas frame"-style choice cards, each opening the editor set up for that choice */
  choices?: { title: string; heading: string; items: { title: string; text: string; image?: string; sub?: string; price?: string; href: string; tone: "blue" | "rose" | "teal" }[] };
  /** two-line hero headline, the second line highlighted (the title then shows above it) */
  headline?: [string, string];
  /** the "Try it before you upload" collage tool */
  tryOn?: boolean;
  /** a closing call-to-action band */
  finalCta?: { title: string; text: string; button: string; href: string };
  /** a specification block: points beside a photo */
  specs?: { title: string; image: string; items: { title: string; text: string }[] };
  /** a numbered parts diagram: markers placed on the photo (x, y in %) */
  parts?: { title: string; image: string; items: { title: string; text: string; x: number; y: number }[] };
  /** how it goes up on the wall */
  install?: { title: string; text: string; image: string };
  /** a closing summary with short bullet points */
  moreInfo?: { text: string; bullets: string[] };
  /** breadcrumb parent (default: Popular Products) */
  parent?: { name: string; href: string };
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
  {
    slug: "canvas-photo-frames",
    parent: { name: "Wall Decoratives", href: "/category/wall-decoratives" },
    title: "Canvas Photo Frames",
    tagline: "Your photo printed on premium canvas and wrapped around a solid wooden frame, ready to hang.",
    perks: ["Gallery wrap", "Printed on the sides too", "Ready to hang"],
    image: "/placeholders/gallery-wrap-canvas-1.webp",
    intro: { heading: "Premium canvas frames", text: "Choose portrait, landscape or square, add your photo and we print it on textured canvas, stretch it over a wooden frame and finish the back so it goes straight on the wall." },
    highlights: [
      { icon: "layers", title: "Wooden frame", text: "Solid pine stretcher bars keep the canvas taut and flat." },
      { icon: "sparkles", title: "9-colour print", text: "Rich, true colour with a soft, textured finish." },
      { icon: "shield", title: "Fade resistant", text: "Pigment inks keep colours bright for years." },
      { icon: "truck", title: "Ready to hang", text: "Hanger fitted on the back, nothing else to buy." },
    ],
    steps: ["Choose portrait, landscape or square", "Add your photo and pick the size", "Preview on a wall or in 3D, then order"],
    products: ["gallery-wrap-canvas", "triptych-canvas-set", "mini-easel-canvas", "kids-growth-chart"],
    faqs: [
      { q: "Is the photo printed on the sides?", a: "Yes. The canvas wraps around the frame and the edges are printed too, so it looks finished from every angle." },
      { q: "What is the canvas made of?", a: "A durable polyester-cotton blend canvas, stretched over solid pine bars with an MDF backing." },
      { q: "How do I hang it?", a: "Mark and drill one hole, put in a nail or screw, and hang the canvas by the hanger on the back." },
      { q: "Can I see it on a wall before I order?", a: "Yes. After adding your photo you can view it on a wall or turn it round in 3D." },
    ],
    choices: {
      title: "Select canvas frame",
      heading: "Select canvas frame",
      items: [
        { title: "Portrait frame", text: "Carved in portrait orientation: best for selfies and portraits.", image: "/pictures/canvas/portrait.webp", href: "/product/gallery-wrap-canvas?design=1&shape=portrait", tone: "blue" },
        { title: "Landscape frame", text: "Carved in landscape orientation: best for family and group photos.", image: "/pictures/canvas/landscape.webp", href: "/product/gallery-wrap-canvas?design=1&shape=landscape", tone: "rose" },
        { title: "Square frame", text: "Carved in a square shape: great for selfies or family photos.", image: "/pictures/canvas/square.webp", href: "/product/gallery-wrap-canvas?design=1&shape=square", tone: "teal" },
      ],
    },
    specs: {
      title: "Specifications",
      image: "/pictures/canvas/install.webp",
      items: [
        { title: "Canvas fabric", text: "Durable, stiff and heavy-duty, with a textured, contemporary finish that suits photographs and fine-art prints. We use a premium polyester-cotton blend that holds high-resolution, multi-colour print." },
        { title: "Printing quality", text: "9-colour inkjet printing with our own colour profiling, for rich, accurate colour and smooth skin tones." },
      ],
    },
    parts: {
      title: "Canvas frame parts",
      image: "/pictures/canvas/back.webp",
      items: [
        { title: "MDF backing", text: "An MDF board on the back adds protection and keeps the wrapped canvas tight.", x: 47, y: 52 },
        { title: "Canvas fabric", text: "Your printed canvas, wrapped around the solid wooden frame.", x: 73, y: 46 },
        { title: "Metal hanger", text: "A metal hanger fitted on the back lets you hang it straight away.", x: 49, y: 13 },
      ],
    },
    install: {
      title: "Easy to install",
      text: "Mark where the hanger should go, drill one hole, put in a nail or screw and hang the canvas by the hanger on the back. Ask a professional to help if your wall needs it.",
      image: "/pictures/canvas/portrait.webp",
    },
    moreInfo: {
      text: "Your photos on canvas make a beautiful piece for your home or office, and a thoughtful gift for the people you love.",
      bullets: ["Matte finish", "Affixed to a wooden frame", "Printed on the sides too", "Premium quality", "Free shipping", "30-day easy returns"],
    },
  },
  {
    slug: "photo-collage-frames",
    parent: { name: "New In", href: "/category/new-in" },
    title: "Photo Collage Frames",
    headline: ["All your photos.", "One stunning frame."],
    tagline: "Add up to 16 photos. We lay them out, you pick the look, and it's the same price for any number of photos.",
    perks: ["Up to 16 photos", "Same price, any number", "Five finishes"],
    image: "/placeholders/four-photo-collage-frame-1.webp",
    intro: { heading: "Three taps to your wall", text: "Add your photos straight from your phone, swipe through the layouts, then see it on a wall, up close and in 3D before you order." },
    highlights: [
      { icon: "layers", title: "Add your photos", text: "Straight from your phone or computer, 2 to 16 at a time." },
      { icon: "palette", title: "Pick a layout", text: "Swipe to try every layout; change gaps, border and background." },
      { icon: "sparkles", title: "See it on a wall", text: "On a wall, up close, and turning in 3D." },
    ],
    steps: ["Add your photos", "Pick a layout and finish", "See it on a wall, then order"],
    products: ["four-photo-collage-frame", "nine-photo-memory-grid", "heart-collage-frame", "gallery-wall-set-of-5"],
    faqs: [
      { q: "How many photos can I use?", a: "From 2 up to 16 in one frame, and the price is the same whatever the number." },
      { q: "How is this different from the Photo Gallery Set?", a: "A collage puts all your photos in one frame; a gallery set is several separate frames hung together." },
      { q: "Will my photos be cropped?", a: "Each photo fills its space. Tap a photo in the editor to move, zoom or switch it to fit so nothing is cut off." },
      { q: "How does acrylic go up on the wall?", a: "Acrylic and floating frames come with steel studs; framed and canvas collages have a hanger on the back." },
      { q: "Are my photos uploaded straight away?", a: "No. They stay on your device while you design, and are only sent when you place your order." },
    ],
    choices: {
      title: "Five ways to hang it",
      heading: "Five ways to hang it",
      items: [
        { title: "Acrylic", text: "Glossy, glass-like, vivid colours.", price: "From ₹599", image: "/pictures/collage/acrylic.webp", href: "/product/four-photo-collage-frame?design=1", tone: "blue" },
        { title: "Black frame", text: "Ribbed black wood frame.", price: "From ₹399", image: "/pictures/collage/black.webp", href: "/product/four-photo-collage-frame?design=1", tone: "blue" },
        { title: "White frame", text: "Ribbed white wood frame.", price: "From ₹399", image: "/pictures/collage/white.webp", href: "/product/four-photo-collage-frame?design=1", tone: "blue" },
        { title: "Canvas", text: "Soft matte, wrapped on wood.", price: "From ₹699", image: "/pictures/collage/canvas.webp", href: "/product/four-photo-collage-frame?design=1", tone: "blue" },
        { title: "Floating frame", text: "Clear acrylic border, steel studs.", price: "From ₹699", image: "/pictures/collage/floating.webp", href: "/product/four-photo-collage-frame?design=1", tone: "blue" },
      ],
    },
    tryOn: true,
    finalCta: { title: "Your favourite moments, finally together.", text: "Up to 16 photos · Same price · Five finishes", button: "Add your photos", href: "/product/four-photo-collage-frame?design=1&photos=1" },
  },
  {
    slug: "wall-photo-calendars",
    parent: { name: "New In", href: "/category/new-in" },
    title: "Wall Photo Calendar 2027",
    headline: ["Your photos. Your dates.", "All year."],
    tagline: "A different photo of yours every month, with the birthdays and anniversaries that matter printed on the right days.",
    perks: ["A3, wire-bound", "12 months, 12 photos", "Your dates printed"],
    image: "/placeholders/wall-photo-calendar-1.webp",
    intro: { heading: "Made to be looked at every day", text: "Everything in your calendar, from the thick satin paper to your family's special dates." },
    highlights: [
      { icon: "layers", title: "Big A3 size", text: "11.7 × 16.5 inches: big enough to read from across the room." },
      { icon: "sparkles", title: "Thick satin paper", text: "Rich colour on a smooth, sturdy page." },
      { icon: "pen", title: "Your special dates", text: "Add birthdays and anniversaries and we print them on the day." },
      { icon: "gift", title: "Wire-bound to hang", text: "Flips over cleanly, with a hanger ready for the wall." },
    ],
    steps: ["Choose the month to start", "Add a photo for every month", "Add your dates, then order"],
    products: ["wall-photo-calendar", "desk-calendar-2027"],
    faqs: [
      { q: "What size is the wall calendar?", a: "A3: 11.7 × 16.5 inches, wire-bound with a hanger." },
      { q: "How many photos do I need?", a: "One for each month, so 12, plus a cover if you like." },
      { q: "Can my calendar start from any month?", a: "Yes. Start it in January or from next month, and it runs for 12 months from there." },
      { q: "Can you print our family's dates?", a: "Yes. Add birthdays and anniversaries while you design and we print them on the right days." },
    ],
    choices: {
      title: "Start in any month",
      heading: "Start in any month",
      items: [
        { title: "New year", text: "A classic calendar year.", sub: "Jan → Dec", href: "/product/wall-photo-calendar", tone: "blue" },
        { title: "From next month", text: "Starts right away, runs for 12 months.", sub: "12 months", href: "/product/wall-photo-calendar", tone: "teal" },
        { title: "Birthday to birthday", text: "Start the year on someone's birthday.", sub: "Any month", href: "/product/wall-photo-calendar", tone: "rose" },
      ],
    },
    finalCta: { title: "Make your 2027 calendar today.", text: "12 photos · Your dates · Free shipping", button: "Design your calendar", href: "/product/wall-photo-calendar" },
  },
  {
    slug: "christmas-ornaments",
    parent: { name: "New In", href: "/category/new-in" },
    noBanner: true,
    title: "Christmas Ornaments",
    headline: ["Festive moments,", "shining on your tree."],
    tagline: "Your photo on a wooden ornament with a name and the year, printed on both sides and hung on a satin ribbon.",
    perks: ["Printed both sides", "Satin ribbon", "Name & year"],
    image: "/placeholders/photo-christmas-ornament-1.webp",
    intro: { heading: "A keepsake for every Christmas", text: "Order one for each family member, or one for every year: the more you order, the less each one costs." },
    highlights: [
      { icon: "sparkles", title: "Printed both sides", text: "Your photo looks right from every angle on the tree." },
      { icon: "gift", title: "Gift-ready", text: "Comes with a satin ribbon in red, green or gold." },
      { icon: "pen", title: "Name & year", text: "Add a name and the year to make it a keepsake." },
    ],
    steps: ["Add your photo", "Add a name and the year, pick the ribbon", "Add to cart"],
    products: ["photo-christmas-ornament"],
    faqs: [
      { q: "Is it printed on both sides?", a: "Yes, the photo is printed on the front and back." },
      { q: "What is it made of?", a: "A smooth wooden tag with a satin ribbon for hanging." },
      { q: "Do I get a discount for more?", a: "Yes. Order 5 or more and each ornament costs less; 10 or more and it drops again." },
    ],
    tiers: true,
    buyBox: true,
    details: true,
  },
  {
    slug: "photo-lamps",
    parent: { name: "New In", href: "/category/new-in" },
    title: "Photo Lamps",
    headline: ["Your memories,", "softly glowing."],
    tagline: "Night lamps that light up your favourite photo or a name, for bedsides, desks and gifts.",
    perks: ["Warm LED light", "USB powered", "Gift box"],
    image: "/placeholders/moon-photo-lamp-1.webp",
    intro: { heading: "Where light meets memories", text: "Pick a photo lamp that glows behind your picture, or an engraved illusion lamp that lights up a name." },
    highlights: [
      { icon: "sparkles", title: "Warm, soft light", text: "Low-heat LED, safe to leave on as a night light." },
      { icon: "layers", title: "Your photo or a name", text: "A printed photo panel, or a name laser-engraved in acrylic." },
      { icon: "gift", title: "Made to gift", text: "Packed in a gift box for birthdays and anniversaries." },
    ],
    steps: ["Choose your lamp", "Add your photo or name", "Add to cart"],
    products: ["moon-photo-lamp", "3d-illusion-name-lamp"],
    faqs: [
      { q: "How is it powered?", a: "By USB, so it works from a phone charger or a computer." },
      { q: "Can I use it as a night light?", a: "Yes. The LED stays cool and is gentle enough to leave on all night." },
    ],
    choices: {
      title: "Choose your lamp",
      heading: "Choose your lamp",
      items: [
        { title: "Moon photo lamp", text: "Your photo glows on a moon-shaped panel.", image: "/placeholders/moon-photo-lamp-1.webp", href: "/product/moon-photo-lamp", tone: "blue" },
        { title: "3D illusion name lamp", text: "A name engraved in acrylic that lights up in 3D lines.", image: "/placeholders/3d-illusion-name-lamp-1.webp", href: "/product/3d-illusion-name-lamp", tone: "teal" },
      ],
    },
    details: true,
  },
  {
    slug: "matte-photo-frames",
    parent: { name: "New In", href: "/category/new-in" },
    title: "Matte Photo Frames",
    headline: ["Glare-free photos,", "beautifully framed."],
    tagline: "Matte lamination cuts reflections, so your photo looks right in a bright room, in a slim frame with a strong hanging clamp.",
    perks: ["Glare-free matte", "Black, white or walnut", "Ready to hang"],
    image: "/placeholders/matte-photo-frame-1.webp",
    intro: { heading: "Why matte?", text: "A matte finish softens reflections from windows and lights, so the photo is easy to see from any angle in the room." },
    highlights: [
      { icon: "shield", title: "No glare", text: "Easy to see from any angle, even opposite a window." },
      { icon: "layers", title: "Slim frame", text: "In black, white or walnut to suit your room." },
      { icon: "truck", title: "Ready to hang", text: "A strong metal clamp on the back." },
    ],
    steps: ["Add your photo", "Pick the size and frame colour", "Add to cart"],
    products: ["matte-photo-frame", "glossy-photo-frame", "glitter-photo-frame", "hearts-effect-photo-frame", "aluminium-photo-frame"],
    faqs: [
      { q: "Matte or glossy: which should I choose?", a: "Matte is best in bright rooms or opposite windows; glossy makes colours pop where there is less glare." },
      { q: "Which frame colours are there?", a: "Black, white and walnut." },
    ],
    buyBox: true,
    details: true,
  },
  {
    slug: "floating-acrylic-photo-frames",
    parent: { name: "New In", href: "/category/new-in" },
    title: "Floating Acrylic Photo Frames",
    headline: ["Your photo,", "floating on your wall."],
    tagline: "Printed behind clear acrylic with a see-through border, held off the wall on steel studs for a modern gallery look.",
    perks: ["Clear border", "Steel studs", "Floats off the wall"],
    image: "/placeholders/floating-glass-frame-1.webp",
    intro: { heading: "Depth you can see", text: "The clear border lets your wall show around the photo and the steel studs hold it away from the wall, so it seems to float." },
    highlights: [
      { icon: "sparkles", title: "Crystal-clear acrylic", text: "Glossy and glass-like, with vivid colour." },
      { icon: "layers", title: "Clear border", text: "Your wall shows around the photo." },
      { icon: "shield", title: "Steel studs", text: "Hold it off the wall; fixings included." },
    ],
    steps: ["Add your photo", "Pick the size", "See it on a wall, then order"],
    products: ["floating-glass-frame", "transparent-acrylic-frame", "extra-large-acrylic-frame"],
    faqs: [
      { q: "How does it go up?", a: "With four steel studs: drill four small holes, screw in the bases and fix the acrylic with the caps." },
      { q: "Can I see it on a wall first?", a: "Yes. After adding your photo you can view it on a wall or turn it round in 3D." },
    ],
    buyBox: true,
    details: true,
  },
];

export const getCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);
