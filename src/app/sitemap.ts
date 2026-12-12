import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { categories } from "@/data/categories";
import { getCatalog } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getCatalog();
  const base = brand.siteUrl;
  const staticPaths = ["", "/about", "/contact", "/faqs", "/terms", "/privacy", "/shipping", "/returns", "/product-finder", "/gift-finder", "/photo-tools", "/track-order"];
  return [
    ...staticPaths.map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.5 })),
    ...categories.map((c) => ({ url: `${base}/category/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: `${base}/product/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: p.images.map((i) => (i.startsWith("http") ? i : `${base}${i}`)),
    })),
  ];
}
