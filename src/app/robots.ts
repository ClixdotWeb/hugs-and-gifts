import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/account", "/api/", "/search"] }],
    sitemap: `${brand.siteUrl}/sitemap.xml`,
  };
}
