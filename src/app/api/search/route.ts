import { NextResponse, type NextRequest } from "next/server";
import { getCategory } from "@/data/categories";
import { fromPrice } from "@/data/products";
import { searchProducts } from "@/lib/search";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const limit = Math.min(20, Number(req.nextUrl.searchParams.get("limit") ?? 8) || 8);
  const results = searchProducts(q, limit).map((p) => ({
    slug: p.slug,
    name: p.name,
    image: p.images[0],
    price: fromPrice(p),
    category: getCategory(p.category)?.name ?? "",
  }));
  return NextResponse.json({ results });
}
