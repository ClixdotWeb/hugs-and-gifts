import type { Metadata } from "next";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getCarouselData } from "@/data/category-carousel";

export const metadata: Metadata = {
  title: "Shop by Category",
  description: "Browse every Hugs & Gifts category — frames, wall art, mugs, cushions, albums, phone cases and more, all personalised.",
  alternates: { canonical: "/shop" },
};

/** Shareable category browser: /shop?category=<slug> opens that category directly. */
export default function ShopPage() {
  const carousel = getCarouselData(12);
  return (
    <div className="container-x pb-10">
      <Breadcrumbs items={[{ name: "Shop" }]} />
      <h1 className="sr-only">Shop all categories</h1>
      <section aria-labelledby="shop-by-category">
        <CategoryCarousel {...carousel} />
      </section>
    </div>
  );
}
