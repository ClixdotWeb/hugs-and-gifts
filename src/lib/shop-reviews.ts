/** Reviews published in the dashboard (Customers → Reviews), for the product pages. Server only. */
import { cacheLife, cacheTag } from "next/cache";
import type { Review } from "@/data/types";
import { listRecords } from "@/lib/admin/store";
import type { ShopReview } from "@/lib/shop-types";

export async function getShopReviews(slug: string): Promise<(Review & { reply?: string })[]> {
  "use cache";
  cacheTag("reviews");
  cacheLife("hours");
  try {
    return (await listRecords<ShopReview>("reviews"))
      .map((r) => r.data)
      .filter((r) => r.productSlug === slug && r.status === "Published")
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(({ author, rating, title, body, date, reply }) => ({ author, rating, title: title ?? "", body, date, reply }));
  } catch {
    return [];
  }
}
