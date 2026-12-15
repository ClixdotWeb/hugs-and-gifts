import { categories } from "@/data/categories";
import { fromPrice, productsInCategory } from "@/data/products";
import { getCatalog } from "@/lib/catalog";

export interface MenuItem {
  slug: string;
  name: string;
  subcategories: { slug: string; name: string }[];
  featured?: { slug: string; name: string; image: string; price: number };
}

/** Small, serialisable menu model built on the server and passed to client components. */
export async function getMenu(): Promise<MenuItem[]> {
  const catalog = await getCatalog();
  return categories.map((c) => {
    const list = productsInCategory(c.slug, catalog);
    const f = list.find((p) => p.popular) ?? list[0];
    return {
      slug: c.slug,
      name: c.name,
      subcategories: c.subcategories,
      featured: f ? { slug: f.slug, name: f.name, image: f.images[0], price: fromPrice(f) } : undefined,
    };
  });
}
