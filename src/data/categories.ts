import type { Category } from "./types";

/** Order here = order in the navigation bar and on the homepage. */
export const categories: Category[] = [
  {
    slug: "popular-products",
    name: "Popular Products",
    kind: "collection",
    blurb: "The pieces our customers order again and again.",
    subcategories: [
      { slug: "best-sellers", name: "Best Sellers" },
      { slug: "top-rated", name: "Top Rated" },
      { slug: "under-499", name: "Under ₹499" },
    ],
  },
  {
    slug: "new-in",
    name: "New In",
    kind: "collection",
    blurb: "Fresh designs, just off the press.",
    subcategories: [
      { slug: "this-month", name: "This Month" },
      { slug: "trending", name: "Trending Now" },
    ],
  },
  {
    slug: "wall-decoratives",
    name: "Wall Decoratives",
    kind: "category",
    blurb: "Turn bare walls into a gallery of your favourite people and places.",
    subcategories: [
      { slug: "canvas-prints", name: "Canvas Prints" },
      { slug: "acrylic-wall-art", name: "Acrylic Wall Art" },
      { slug: "wall-clocks", name: "Photo Wall Clocks" },
      { slug: "photo-tiles", name: "Photo Tiles" },
      { slug: "nameplates", name: "Nameplates" },
    ],
  },
  {
    slug: "wall-photo-frames",
    name: "Wall Photo Frames",
    kind: "category",
    blurb: "Classic frames and collage sets, ready to hang.",
    subcategories: [
      { slug: "single-frames", name: "Single Frames" },
      { slug: "collage-frames", name: "Collage Frames" },
      { slug: "gallery-sets", name: "Gallery Wall Sets" },
    ],
  },
  {
    slug: "desk-decoratives",
    name: "Desk Decoratives",
    kind: "category",
    blurb: "Small keepsakes that brighten every workspace.",
    subcategories: [
      { slug: "table-frames", name: "Table-top Frames" },
      { slug: "photo-lamps", name: "Photo Lamps" },
      { slug: "desk-calendars", name: "Desk Calendars" },
      { slug: "photo-stands", name: "Photo Stands" },
    ],
  },
  {
    slug: "photo-albums-prints",
    name: "Photo Albums & Prints",
    kind: "category",
    blurb: "Hold your memories in your hands again.",
    subcategories: [
      { slug: "photo-books", name: "Photo Books" },
      { slug: "photo-prints", name: "Photo Prints" },
      { slug: "polaroid-prints", name: "Instant-style Prints" },
    ],
  },
  {
    slug: "home-decoratives",
    name: "Home Decoratives",
    kind: "category",
    blurb: "Personal touches for every room in the house.",
    subcategories: [
      { slug: "cushions", name: "Cushions" },
      { slug: "fridge-magnets", name: "Fridge Magnets" },
      { slug: "home-gifts", name: "Home Gifts" },
    ],
  },
  {
    slug: "mugs-drinkware",
    name: "Mugs & Drinkware",
    kind: "category",
    blurb: "Photo mugs, magic mugs and bottles, made for every sip.",
    subcategories: [
      { slug: "photo-mugs", name: "Photo Mugs" },
      { slug: "magic-mugs", name: "Magic & Colour Mugs" },
      { slug: "bottles", name: "Bottles & Sippers" },
    ],
  },
  {
    slug: "car-accessories",
    name: "Car Accessories",
    kind: "category",
    blurb: "Take the people you love along for the ride.",
    subcategories: [
      { slug: "car-hangings", name: "Car Hangings" },
      { slug: "dashboard-frames", name: "Dashboard Frames" },
      { slug: "keychains", name: "Keychains" },
    ],
  },
  {
    slug: "fashion-accessories",
    name: "Fashion & Accessories",
    kind: "category",
    blurb: "Wear your story — tees, totes and more.",
    subcategories: [
      { slug: "t-shirts", name: "T-shirts" },
      { slug: "tote-bags", name: "Tote Bags" },
      { slug: "wallets", name: "Wallets" },
      { slug: "travel-accessories", name: "Travel Accessories" },
      { slug: "jewellery-keychains", name: "Jewellery & Keychains" },
    ],
  },
  {
    slug: "kids-zone",
    name: "Kids Zone",
    kind: "category",
    blurb: "Playful, personalised things for little ones.",
    subcategories: [
      { slug: "puzzles", name: "Photo Puzzles" },
      { slug: "school-labels", name: "School Labels" },
      { slug: "kids-bottles", name: "Bottles & Tiffins" },
      { slug: "kids-stationery", name: "Kids Stationery" },
    ],
  },
  {
    slug: "mobile-accessories",
    name: "Mobile Accessories",
    kind: "category",
    blurb: "Cases and grips that are unmistakably yours.",
    subcategories: [
      { slug: "phone-cases", name: "Phone Cases" },
      { slug: "pop-grips", name: "Phone Grips" },
      { slug: "phone-stands", name: "Phone Stands" },
    ],
  },
  {
    slug: "business-needs",
    name: "Business Needs",
    kind: "category",
    blurb: "Print essentials that make a sharp first impression.",
    subcategories: [
      { slug: "visiting-cards", name: "Visiting Cards" },
      { slug: "stickers", name: "Stickers & Labels" },
      { slug: "corporate-gifts", name: "Corporate Gifts" },
      { slug: "office-stationery", name: "Office Stationery" },
    ],
  },
  {
    slug: "gifting",
    name: "Gifting",
    kind: "collection",
    blurb: "Thoughtful, made-for-them gifts for every occasion.",
    subcategories: [
      { slug: "birthday", name: "Birthday Gifts" },
      { slug: "anniversary", name: "Anniversary Gifts" },
      { slug: "valentines", name: "Valentine's Gifts" },
      { slug: "corporate", name: "Corporate Gifts" },
    ],
  },
];

export const realCategories = categories.filter((c) => c.kind === "category");

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}
