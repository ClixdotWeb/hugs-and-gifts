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
import { CategoryShowcase, SearchBand } from "@/components/home/HomeExtras";
import { brand } from "@/config/brand";
import { getProduct, products, productsInCategory } from "@/data/products";
import { getCatalog } from "@/lib/catalog";

/** shown first in Popular Products, under these short names; each opens its collection landing page */
/** the New In row: six categories, each opening its own page */
const NEW_IN: [slug: string, label: string, collection: string][] = [
  ["four-photo-collage-frame", "Photo Collage Frames", "photo-collage-frames"],
  ["wall-photo-calendar", "Wall Photo Calendars", "wall-photo-calendars"],
  ["photo-christmas-ornament", "Christmas Ornaments", "christmas-ornaments"],
  ["moon-photo-lamp", "Photo Lamps", "photo-lamps"],
  ["matte-photo-frame", "Matte Photo Frames", "matte-photo-frames"],
  ["floating-glass-frame", "Floating Acrylic Photo Frames", "floating-acrylic-photo-frames"],
];

const FEATURED: [slug: string, label: string, collection: string][] = [
  ["hardcover-photo-book", "Photo Albums", "photo-albums"],
  ["personalised-name-pencils", "Name Pencils", "name-pencils"],
  ["hard-shell-photo-phone-case", "Mobile Cases", "mobile-cases"],
  ["photo-fridge-magnets", "Fridge Magnets", "fridge-magnets"],
  ["gallery-wall-set-of-5", "Photo Gallery Set", "photo-gallery-set"],
  ["engraved-metal-name-pen", "Metal Name Pens", "metal-name-pens"],
];

export const metadata: Metadata = {
  title: { absolute: `${brand.name} — Personalised Photo Gifts, Frames & Prints` },
  description:
    "Design personalised photo frames, canvas prints, mugs, cushions, phone cases and albums in minutes. Premium printing, free delivery over ₹499 and 30-day returns.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const catalog = await getCatalog();
  const carousel = getCarouselData(8, catalog);
  const featured = FEATURED.flatMap(([slug]) => getProduct(slug, catalog) ?? []);
  const popular = [...featured, ...productsInCategory("popular-products", catalog).filter((p) => !featured.includes(p))].slice(0, 12);
  // products added in the dashboard and marked "New in" lead the row
  const builtInSlugs = new Set(products.map((p) => p.slug));
  const newIn = [...catalog.filter((p) => p.newIn && !builtInSlugs.has(p.slug)), ...NEW_IN.flatMap(([slug]) => getProduct(slug, catalog) ?? [])];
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
      <SearchBand />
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
        labels={Object.fromEntries(FEATURED.map(([s, l]) => [s, l]))}
        hrefs={Object.fromEntries(FEATURED.map(([s, , c]) => [s, `/collections/${c}`]))}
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
        labels={Object.fromEntries(NEW_IN.map(([s, l]) => [s, l]))}
        hrefs={Object.fromEntries(NEW_IN.map(([s, , c]) => [s, `/collections/${c}`]))}
        images={{ "four-photo-collage-frame": "/pictures/collage/acrylic.webp" }}
      />
      </div>

      {/* every category, one tab at a time */}
      <div className="cv-auto">
        <CategoryShowcase />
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
