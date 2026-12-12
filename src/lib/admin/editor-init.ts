import { realCategories } from "@/data/categories";
import { products } from "@/data/products";
import type { Product } from "@/data/types";
import { dbConfigured } from "./db";

/** the product types already in the shop, for the "Product type" suggestions */
export const knownTypes = () => [...new Set(products.map((p) => p.type))].sort();

export function saveNote(error?: string) {
  if (!dbConfigured()) return "Connect the database (see Overview) to save products. You can still fill everything in and preview it.";
  return error;
}

export function blankProduct(): Product {
  const cat = realCategories[0];
  return {
    id: "",
    slug: "",
    name: "",
    category: cat.slug,
    subcategory: cat.subcategories[0]?.slug ?? "",
    type: "",
    shortDescription: "",
    description: "",
    highlights: [],
    images: [],
    unit: "Each",
    sizes: [{ id: "", label: "Standard", widthIn: 8, heightIn: 8, price: 0 }],
    maxQuantity: 10,
    personalisation: { photoSlots: [{ x: 0, y: 0, w: 1, h: 1 }], allowText: true, mockup: "frame" },
    occasions: [],
    recipients: [],
    rating: 0,
    reviewCount: 0,
    dispatchDays: 2,
  };
}
