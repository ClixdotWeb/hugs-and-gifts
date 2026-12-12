import { NextResponse, type NextRequest } from "next/server";
import { getCategory } from "@/data/categories";
import { fromPrice } from "@/data/products";
import { getCatalog } from "@/lib/catalog";
import { suggest } from "@/lib/search";

/** live search suggestions: matching products plus the categories / product types to browse */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const limit = Math.min(20, Number(req.nextUrl.searchParams.get("limit") ?? 6) || 6);
  const { products, groups, total } = suggest(q, limit, await getCatalog());
  return NextResponse.json({
    results: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      image: p.images[0],
      price: fromPrice(p),
      category: getCategory(p.category)?.name ?? "",
    })),
    groups,
    total,
  });
}
