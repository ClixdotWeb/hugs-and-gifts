import type { Metadata } from "next";
import { CategoryCarousel } from "@/components/home/CategoryCarousel";
import { EnvelopeReveal } from "@/components/home/EnvelopeReveal";
import { Hero } from "@/components/home/Hero";
import { RibbonDivider } from "@/components/home/RibbonDivider";
import { getCarouselData } from "@/data/category-carousel";
import {
  BrandStory,
  BulkOrders,
  ServiceHighlights,
  StatsBand,
  Vision,
} from "@/components/home/sections";
import { CategoryRail } from "@/components/ui/CategoryRail";
import { brand } from "@/config/brand";
import { productsInCategory } from "@/data/products";

export const metadata: Metadata = {
  title: { absolute: `${brand.name} — Personalised Photo Gifts, Frames & Prints` },
  description:
    "Design personalised photo frames, canvas prints, mugs, cushions, phone cases and albums in minutes. Premium printing, free delivery over ₹499 and 30-day returns.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const carousel = getCarouselData();
  const popular = productsInCategory("popular-products").slice(0, 10);
  const newIn = productsInCategory("new-in").slice(0, 10);
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.name,
    url: brand.siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${brand.siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <Hero />
      {/* faint pink ribbon along the bottom of the hero, then breathing room before the categories */}
      <RibbonDivider />
      <section aria-labelledby="shop-by-category" className="container-x section-y">
        <CategoryCarousel {...carousel} />
      </section>

      <CategoryRail
        id="popular"
        eyebrow="Customer favourites"
        title="Popular Products"
        subtitle="Loved by thousands and easy to personalise."
        href="/category/popular-products"
        products={popular}
        variant="tile"
      />
      <div className="bg-surface">
      <CategoryRail
        id="new-in"
        eyebrow="Just landed"
        title="New In"
        subtitle="Fresh ideas, just added to the studio."
        href="/category/new-in"
        products={newIn}
      />
      </div>

      {/* Everything below is off-screen on first load: cv-auto lets the browser skip its layout/paint until needed. */}

      <EnvelopeReveal />
      <div className="cv-auto">
        <BrandStory />
      </div>
      <div className="cv-auto">
        <StatsBand />
      </div>
      <div className="cv-auto">
        <Vision />
      </div>
      <div className="cv-auto">
        <BulkOrders />
      </div>
      <div className="cv-auto">
        <ServiceHighlights />
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }} />
    </>
  );
}
