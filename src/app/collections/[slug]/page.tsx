import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, ChevronDown, Droplet, Gift, Layers, Palette, PenLine, RotateCcw, ShieldCheck, Sparkles, Truck, BadgeCheck } from "lucide-react";
import { PhoneFinder } from "@/components/listing/PhoneFinder";
import { ProductConfigurator } from "@/components/product/ProductConfigurator";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductDetailRows } from "@/components/product/ProductDetailRows";
import { detailsFor } from "@/data/product-details";
import { bulkTiers } from "@/lib/pricing";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductCard } from "@/components/ui/ProductCard";
import { brand } from "@/config/brand";
import { COLLECTIONS, getCollection, type HighlightIcon } from "@/data/collections";
import { fromMrp, fromPrice, getProduct } from "@/data/products";
import { formatINR } from "@/lib/format";

/**
 * Collection landing page (Popular Products tiles): banner, what it is, why you'll love it,
 * how to order, the products, and FAQs. Mobile cases add the brand → model finder.
 */

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = getCollection(slug);
  if (!c) return {};
  return {
    title: `Personalised ${c.title}`,
    description: `${c.tagline} Design online at ${brand.name}.`,
    alternates: { canonical: `/collections/${c.slug}` },
    openGraph: { title: `${c.title} | ${brand.name}`, description: c.tagline, images: [c.image] },
  };
}

const ICONS: Record<HighlightIcon, React.ComponentType<{ className?: string }>> = {
  sparkles: Sparkles,
  shield: ShieldCheck,
  droplet: Droplet,
  palette: Palette,
  truck: Truck,
  gift: Gift,
  layers: Layers,
  pen: PenLine,
};

/** the URL is read inside Suspense, so navigation shows the skeleton instantly (as on category pages) */
export default function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <CollectionContent params={params} />
    </Suspense>
  );
}

function CollectionSkeleton() {
  return (
    <div className="container-x animate-pulse pb-10 pt-4" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-48 rounded bg-surface" />
      <div className="mt-4 h-[420px] rounded-[2rem] bg-surface" />
      <div className="mx-auto mt-14 h-10 w-2/3 rounded bg-surface" />
      <div className="mt-8 grid grid-cols-2 grid-gap lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-40 rounded-3xl bg-surface" />
        ))}
      </div>
    </div>
  );
}

async function CollectionContent({ params }: Pick<PageProps<"/collections/[slug]">, "params">) {
  const { slug } = await params;
  const c = getCollection(slug);
  if (!c) notFound();
  const products = c.products.flatMap((s) => getProduct(s) ?? []);
  const main = products[0];
  const cases = c.phoneFinder
    ? products
        .filter((p) => p.personalisation.mockup === "phone")
        .map((p) => ({ slug: p.slug, name: p.name.replace(/ Photo Phone Case| Phone Case/, ""), note: p.shortDescription.split(/[.—]/)[0], price: fromPrice(p), mrp: fromMrp(p) }))
    : [];
  // mobile cases start from the cheapest case, not an accessory
  const from = cases.length ? Math.min(...cases.map((x) => x.price)) : Math.min(...products.map(fromPrice));
  const mainMrp = main ? fromMrp(main) : undefined;
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <div className="container-x pb-10 sm:pb-14">
      <Breadcrumbs items={[{ name: "Popular Products", href: "/category/popular-products" }, { name: c.title }]} />

      {/* banner (pencils and pens open straight on the product instead) */}
      {!c.noBanner && (
      <section aria-labelledby="collection-title" className="grid overflow-hidden rounded-[2rem] bg-brand-900 text-white md:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col justify-center gap-5 p-6 sm:p-10 lg:p-14">
          <p className="eyebrow text-brand-300">Personalised for you</p>
          <h1 id="collection-title" className="font-heading text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
            {c.title}
          </h1>
          <p className="max-w-md text-[15px] text-white/80 sm:text-base">{c.tagline}</p>
          <p className="flex items-baseline gap-2.5">
            <span className="text-sm text-white/70">Starting at</span>
            <span className="text-3xl font-bold tabular-nums">{formatINR(from)}</span>
            {mainMrp && fromPrice(main) === from && <span className="text-white/50 line-through tabular-nums">{formatINR(mainMrp)}</span>}
          </p>
          <ul className="flex flex-wrap gap-2">
            {c.perks.map((p) => (
              <li key={p} className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold ring-1 ring-white/20 sm:text-sm">
                {p}
              </li>
            ))}
          </ul>
          <div>
            <Link href={c.phoneFinder ? "#find-your-phone" : c.buyBox ? "#buy" : `/product/${main.slug}`} className="btn inline-flex bg-white px-6 py-3 text-[15px] text-brand-900 hover:bg-brand-50">
              {c.phoneFinder ? "Find your phone" : "Start designing"} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="relative min-h-[260px] md:min-h-[420px]">
          <Image src={c.image} alt="" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </div>
      </section>
      )}

      {c.phoneFinder && (
        <div className="mt-10 sm:mt-14">
          <PhoneFinder products={products} />
        </div>
      )}

      {/* the shapes it comes in, shown with sample photos */}
      {c.shapes && (
        <section aria-labelledby="shapes-heading" className="mt-10 rounded-[2rem] bg-brand-50 p-6 ring-1 ring-brand-200 sm:mt-14 sm:p-10">
          <h2 id="shapes-heading" className="text-center font-heading text-xl font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
            Pick your shape
          </h2>
          <ul className="mx-auto mt-6 grid max-w-3xl grid-cols-3 gap-4 sm:gap-8">
            {c.shapes.map((shape, i) => (
              <li key={shape}>
                {/* tapping a shape chooses it in the product section below */}
                <Link
                  href={`/collections/${c.slug}?shape=${shape}#buy`}
                  scroll={false}
                  className="group flex flex-col items-center gap-3 rounded-3xl p-2 transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                >
                  <ShapedPhoto shape={shape} src={`/pictures/samples/family-${[3, 7, 9][i % 3]}.webp`} />
                  <span className="text-[15px] font-semibold text-ink group-hover:text-brand">{shape === "circle" ? "Round" : shape === "heart" ? "Heart" : "Square"}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand ring-1 ring-brand-200 group-hover:bg-brand group-hover:text-white">Choose</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* the main product's own buying section, as on its product page */}
      {c.buyBox && main && (
        <section id="buy" aria-labelledby="buy-heading" className={`scroll-mt-24 ${c.noBanner ? "mt-2" : "mt-10 sm:mt-14"}`}>
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
            {/* desktop: the photos stay in view while the options scroll beside them */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <ProductGallery images={main.images} name={main.name} />
            </div>
            <div className="space-y-5">
              <div>
                {/* without the banner, the product name is the page heading */}
                <BuyHeading asH1={!!c.noBanner}>{main.name}</BuyHeading>
                <p className="mt-2 text-sm text-muted">
                  ★ {main.rating.toFixed(1)} · {main.reviewCount} reviews
                </p>
                <p className="mt-3 text-muted">{main.shortDescription}</p>
              </div>
              <Suspense fallback={<div className="h-64 rounded-2xl bg-surface" />}>
                <ProductConfigurator product={main} />
              </Suspense>
            </div>
          </div>
        </section>
      )}

      {/* buy more, save more */}
      {c.tiers && !c.buyBox && main && (
        <section aria-labelledby="tiers-heading" className="mt-10 sm:mt-14">
          <h2 id="tiers-heading" className="text-center font-heading text-xl font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
            Buy more, save more
          </h2>
          <ul className="mx-auto mt-6 grid max-w-4xl grid-cols-3 gap-3 sm:gap-5">
            {[{ min: 1, percentOff: 0 }, ...bulkTiers.slice().reverse()].map((t) => (
              <li key={t.min} className={`rounded-3xl p-4 text-center ring-1 sm:p-6 ${t.percentOff ? "bg-brand-900 text-white ring-brand-900" : "bg-white ring-line"}`}>
                <p className={`text-xs font-semibold uppercase tracking-[0.12em] sm:text-sm ${t.percentOff ? "text-brand-300" : "text-muted"}`}>
                  {t.min === 1 ? "Any quantity" : `Buy ${t.min} or more`}
                </p>
                <p className="mt-2 font-heading text-2xl font-bold tabular-nums sm:text-3xl">{formatINR(Math.round(fromPrice(main) * (1 - t.percentOff / 100)))}</p>
                <p className={`mt-1 text-xs sm:text-sm ${t.percentOff ? "text-white/70" : "text-muted"}`}>{t.percentOff ? `each · save ${t.percentOff}%` : "each"}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* what it is + why you'll love it */}
      <section aria-labelledby="why-heading" className="section-y">
        <div className="section-head mx-auto max-w-3xl text-center">
          <h2 id="why-heading" className="section-title">
            {c.intro.heading}
          </h2>
          <p className="mt-3 text-[15px] text-muted sm:text-base">{c.intro.text}</p>
        </div>
        <ul className={`grid grid-gap sm:grid-cols-2 ${c.highlights.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {c.highlights.map((h) => {
            const Icon = ICONS[h.icon];
            return (
              <li key={h.title} className="card card-pad">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-heading text-lg font-bold text-brand-900">{h.title}</h3>
                <p className="mt-1 text-sm text-muted">{h.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {c.details && main && <ProductDetailRows rows={detailsFor(main)} images={main.images} name={main.name} />}

      {/* how to order */}
      <section aria-labelledby="steps-heading" className="rounded-[2rem] bg-brand-50 p-6 ring-1 ring-brand-200 sm:p-10">
        <h2 id="steps-heading" className="text-center font-heading text-xl font-bold text-brand-900 sm:text-2xl">
          Order in 3 simple steps
        </h2>
        <ol className="mt-6 grid gap-6 sm:mt-8 sm:grid-cols-3">
          {c.steps.map((s, i) => (
            <li key={s} className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-brand-900 font-heading text-lg font-bold text-white">{i + 1}</span>
              <span className="text-[15px] font-semibold text-ink">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* products */}
      <section aria-labelledby="products-heading" className="section-y">
        <div className="section-head flex items-end justify-between gap-4">
          <h2 id="products-heading" className="section-title">
            {c.phoneFinder ? "Cases & accessories" : `Shop ${c.title.toLowerCase()}`}
          </h2>
          <p className="shrink-0 text-sm text-muted">{products.length} products</p>
        </div>
        <div className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* promise */}
      <ul className="grid grid-gap sm:grid-cols-3">
        {[
          { Icon: Truck, t: "Free shipping", d: "On every order over ₹499, all over India." },
          { Icon: RotateCcw, t: "30-day easy returns", d: "Not happy? We reprint or refund, no questions asked." },
          { Icon: BadgeCheck, t: "Quality checked", d: "Every piece is checked by hand before it's packed." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="flex items-start gap-4 rounded-2xl bg-surface p-5">
            <Icon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <span className="block font-semibold text-ink">{t}</span>
              <span className="block text-sm text-muted">{d}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* FAQs */}
      <section aria-labelledby="faq-heading" className="section-y mx-auto max-w-3xl">
        <h2 id="faq-heading" className="section-title section-head text-center">
          Frequently asked questions
        </h2>
        <div className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
          {c.faqs.map((f) => (
            <details key={f.q} className="group bg-white">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-semibold text-ink hover:bg-brand-50/50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-4 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
    </div>
  );
}

/** a sample photo cut to a magnet shape, with a glossy edge */
function ShapedPhoto({ shape, src }: { shape: "square" | "circle" | "heart"; src: string }) {
  const id = `shape-${shape}`;
  const clip =
    shape === "circle" ? (
      <circle cx="50" cy="50" r="48" />
    ) : shape === "heart" ? (
      <path d="M50 92 C8 64 2 40 14 22 C26 6 44 10 50 26 C56 10 74 6 86 22 C98 40 92 64 50 92 Z" />
    ) : (
      <rect x="4" y="4" width="92" height="92" rx="12" />
    );
  return (
    <svg viewBox="0 0 100 100" className="w-full max-w-[200px] drop-shadow-[0_14px_22px_rgba(29,53,87,0.22)]" role="img" aria-label={`${shape} magnet`}>
      <defs>
        <clipPath id={id}>{clip}</clipPath>
        <linearGradient id={`${id}-gloss`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".45" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <image href={src} x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={`url(#${id}-gloss)`} />
      </g>
    </svg>
  );
}

function BuyHeading({ asH1, children }: { asH1: boolean; children: React.ReactNode }) {
  const cls = "font-heading text-2xl font-bold leading-tight text-brand-900 sm:text-[30px] lg:text-4xl";
  return asH1 ? (
    <h1 id="buy-heading" className={cls}>
      {children}
    </h1>
  ) : (
    <h2 id="buy-heading" className={cls}>
      {children}
    </h2>
  );
}
