import type { Metadata } from "next";
import { ProductDetailRows } from "@/components/product/ProductDetailRows";
import { detailsFor } from "@/data/product-details";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Check, Star } from "lucide-react";
import { DeliveryEstimator } from "@/components/product/DeliveryEstimator";
import { HowItWorks } from "@/components/product/HowItWorks";
import { ProductConfigurator } from "@/components/product/ProductConfigurator";
import { ProductGallery } from "@/components/product/ProductGallery";
import { Accordion } from "@/components/ui/Accordion";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CategoryRail } from "@/components/ui/CategoryRail";
import { PriceTag } from "@/components/ui/PriceTag";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { brand } from "@/config/brand";
import { getCategory } from "@/data/categories";
import { faqsFor, ratingBreakdown, reviewsFor } from "@/data/content";
import { fromMrp, fromPrice, getProduct, products } from "@/data/products";
import type { Product } from "@/data/types";
import { getCatalog } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { getShopReviews } from "@/lib/shop-reviews";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(slug, await getCatalog());
  if (!p) return {};
  const description = `${p.shortDescription} Personalise online from ₹${fromPrice(p)}. ${p.highlights.slice(0, 2).join(". ")}.`;
  return {
    title: p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: `${p.name} | ${brand.name}`, description, images: [{ url: p.images[0], width: 800, height: 800, alt: p.name }] },
  };
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-x grid animate-pulse gap-8 pt-12 lg:grid-cols-2" aria-busy="true" aria-label="Loading product">
      <div className="aspect-square rounded-2xl bg-surface" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 rounded bg-surface" />
        <div className="h-6 w-1/3 rounded bg-surface" />
        <div className="h-32 rounded bg-surface" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/product/[slug]">, "params">) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const product = getProduct(slug, catalog);
  if (!product) notFound();
  const category = getCategory(product.category)!;
  // reviews added in the dashboard come first
  const reviews: (ReturnType<typeof reviewsFor>[number] & { reply?: string })[] = [...(await getShopReviews(product.slug)), ...reviewsFor(product)];
  const faqs = faqsFor(product);
  const related = catalog.filter((p) => p.id !== product.id && (p.category === product.category || p.type === product.type)).slice(0, 10);

  return (
    <div className="pb-6">
      <div className="container-x">
        <Breadcrumbs items={[{ name: category.name, href: `/category/${category.slug}` }, { name: product.name }]} />

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
          {/* desktop: the photos stay in view while the options scroll beside them */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductGallery images={product.images} name={product.name} product={product} />
          </div>

          <div className="space-y-5">
            <div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {product.popular && <Badge tone="brand">Bestseller</Badge>}
                {product.newIn && <Badge tone="new">New</Badge>}
                {fromMrp(product) && <Badge tone="sale">Sale</Badge>}
              </div>
              <h1 className="text-[22px] leading-tight sm:text-[30px] lg:text-4xl">{product.name}</h1>
              {product.reviewCount > 0 ? (
                <a href="#reviews" className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand">
                  <Stars rating={product.rating} />
                  <span>
                    {product.rating.toFixed(1)} · {product.reviewCount} reviews
                  </span>
                </a>
              ) : (
                <p className="mt-2 text-sm text-muted">New in · no reviews yet</p>
              )}
              <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">{product.shortDescription}</p>
            </div>

            <Suspense
              fallback={
                <div className="space-y-4">
                  <PriceTag
                    price={fromPrice(product)}
                    mrp={fromMrp(product)}
                    unit={product.unit === "Each Pack" && product.packSize ? `Each Pack of ${product.packSize}` : product.unit}
                    size="lg"
                  />
                  <div className="h-40 rounded-xl bg-surface" />
                </div>
              }
            >
              <ProductConfigurator product={product} />
            </Suspense>

            <DeliveryEstimator dispatchDays={product.dispatchDays} />
            <TrustBadges compact className="rounded-2xl bg-surface p-4" />
            <WhatsAppButton
              message={`Hi ${brand.name}, I have a question about the ${product.name}.`}
              label="Questions? Ask us on WhatsApp"
              variant="outline"
              className="w-full"
            />
          </div>
        </div>

        <HowItWorks />

        {/* what each part of the product is, photo by photo */}
        <ProductDetailRows rows={detailsFor(product)} images={product.images} name={product.name} />

        {/* Details */}
        <div className="grid gap-8 sm:gap-10 lg:grid-cols-[1fr_380px]">
          <div className="space-y-8 sm:space-y-10">
            <section aria-labelledby="details-heading">
              <h2 id="details-heading" className="section-title mb-3">
                Specifications
              </h2>
              <p className="text-sm leading-relaxed text-muted sm:text-base">{product.description}</p>
              <ul className="mt-4 space-y-2">
                {product.highlights.map((h) => (
                  <li key={h} className="flex gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                    {h}
                  </li>
                ))}
              </ul>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 rounded-2xl bg-surface p-4 text-sm sm:grid-cols-3">
                <Spec label="Category" value={category.name} />
                <Spec label="Type" value={product.type} />
                <Spec label="Sold as" value={product.unit === "Each Pack" ? `Pack of ${product.packSize}` : "Single item"} />
                <Spec label="Sizes" value={product.sizes.map((s) => s.label).join(", ")} />
                <Spec label="Photos" value={`${product.personalisation.photoSlots.length}`} />
                <Spec label="Printed in" value={`${product.dispatchDays} working ${product.dispatchDays === 1 ? "day" : "days"}`} />
              </dl>
            </section>

            <section aria-labelledby="faq-heading">
              <h2 id="faq-heading" className="section-title mb-3">
                Frequently asked questions
              </h2>
              <Accordion items={faqs} />
            </section>
          </div>

          <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-40">
            <h2 id="reviews-heading" className="section-title mb-3">
              Customer reviews
            </h2>
            {product.reviewCount > 0 ? <ReviewSummary product={product} /> : reviews.length > 0 ? null : <p className="rounded-2xl bg-surface p-4 text-sm text-muted">No reviews yet. Be the first to share how yours turned out.</p>}
            <ul className="mt-4 space-y-4">
              {reviews.map((r, i) => (
                <li key={i} className="border-b border-line pb-4">
                  <div className="flex items-center gap-2">
                    <Stars rating={r.rating} />
                    <p className="text-sm font-bold">{r.title}</p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{r.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {r.author} · Verified buyer · <time dateTime={r.date}>{formatDate(r.date)}</time>
                  </p>
                  {r.reply && <p className="mt-2 rounded-xl bg-surface px-3 py-2 text-sm"><b>Reply from us:</b> {r.reply}</p>}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="mt-6">
        <CategoryRail id="related" title="You may also like" href={`/category/${category.slug}`} products={related} />
      </div>

      <ProductJsonLd product={product} reviews={reviews} />
    </div>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`size-4 ${s <= Math.round(rating) ? "fill-brand-500 text-brand-500" : "text-line"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

function ReviewSummary({ product }: { product: Product }) {
  const rows = ratingBreakdown(product);
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div className="flex gap-5 rounded-2xl bg-surface p-4">
      <div className="text-center">
        <p className="font-heading text-4xl font-semibold">{product.rating.toFixed(1)}</p>
        <Stars rating={product.rating} />
        <p className="mt-1 text-xs text-muted">{product.reviewCount} reviews</p>
      </div>
      <ul className="flex-1 space-y-1" aria-label="Rating breakdown">
        {rows.map((r) => (
          <li key={r.stars} className="flex items-center gap-2 text-xs">
            <span className="w-3">{r.stars}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="w-8 text-right text-muted">{r.count}</span>
            <span className="sr-only">{r.stars}-star reviews</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProductJsonLd({ product, reviews }: { product: Product; reviews: ReturnType<typeof reviewsFor> }) {
  const prices = product.sizes.map((s) => s.price);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.id,
    description: product.description,
    image: product.images.map((i) => `${brand.siteUrl}${i}`),
    brand: { "@type": "Brand", name: brand.name },
    category: getCategory(product.category)?.name,
    aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount },
    review: reviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      datePublished: r.date,
      name: r.title,
      reviewBody: r.body,
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
    })),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: product.sizes.length,
      availability: "https://schema.org/InStock",
      url: `${brand.siteUrl}/product/${product.slug}`,
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />;
}
