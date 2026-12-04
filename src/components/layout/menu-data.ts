import { categories } from "@/data/categories";
import { fromPrice, productsInCategory } from "@/data/products";

export interface MenuItem {
  slug: string;
  name: string;
  subcategories: { slug: string; name: string }[];
  featured?: { slug: string; name: string; image: string; price: number };
}

/** Small, serialisable menu model built on the server and passed to client components. */
export function getMenu(): MenuItem[] {
  return categories.map((c) => {
    const list = productsInCategory(c.slug);
    const f = list.find((p) => p.popular) ?? list[0];
    return {
      slug: c.slug,
      name: c.name,
      subcategories: c.subcategories,
      featured: f ? { slug: f.slug, name: f.name, image: f.images[0], price: fromPrice(f) } : undefined,
    };
  });
}
