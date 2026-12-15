import { SAMPLE_PHOTOS } from "@/data/sample-photos";
import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Check, ChevronDown, Droplet, Gift, Layers, Palette, PenLine, RotateCcw, ShieldCheck, Sparkles, Truck, BadgeCheck } from "lucide-react";
import { CollageTryOn } from "@/components/listing/CollageTryOn";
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
import { getCatalog } from "@/lib/catalog";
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
  const catalog = await getCatalog();
  const products = c.products.flatMap((s) => getProduct(s, catalog) ?? []);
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
      <Breadcrumbs items={[c.parent ?? { name: "Popular Products", href: "/category/popular-products" }, { name: c.title }]} />

      {/* banner (pencils and pens open straight on the product instead) */}
      {!c.noBanner && (
      <section aria-labelledby="collection-title" className="relative isolate flex flex-col overflow-hidden rounded-2xl bg-brand-900 text-white sm:rounded-[2rem] md:min-h-[420px]">
        {/* phones: the photo sits on top and fades down into the navy panel; from md it melts in from the right */}
        <div className="relative h-44 [mask-image:linear-gradient(to_bottom,black_45%,transparent)] sm:h-56 md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[66%] md:[mask-image:linear-gradient(to_right,transparent,rgba(0,0,0,0.15)_15%,rgba(0,0,0,0.5)_35%,rgba(0,0,0,0.85)_55%,black_72%)]">
          <Image src={c.image} alt="" fill priority sizes="(max-width: 768px) 100vw, 66vw" className="object-cover" />
        </div>
        <div className="relative z-10 -mt-10 flex flex-col gap-3 px-5 pb-5 sm:-mt-12 sm:px-8 sm:pb-8 md:mt-0 md:max-w-[56%] md:justify-center md:gap-5 md:p-10 lg:p-14">
          <p className="eyebrow text-brand-300">{c.headline ? c.title : "Personalised for you"}</p>
          <h1 id="collection-title" className="font-heading text-[26px] font-bold leading-[1.15] text-white sm:text-4xl lg:text-5xl">
            {c.headline ? (
              <>
                <span className="sr-only">{c.title}: </span>
                {c.headline[0]}{" "}
                <span className="text-brand-300 md:block">{c.headline[1]}</span>
              </>
            ) : (
              c.title
            )}
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-white/80 sm:text-base">{c.tagline}</p>
          <p className="flex items-baseline gap-2">
            <span className="text-xs text-white/70 sm:text-sm">Starting at</span>
            <span className="text-2xl font-bold tabular-nums sm:text-3xl">{formatINR(from)}</span>
            {mainMrp && fromPrice(main) === from && <span className="text-sm text-white/50 line-through tabular-nums sm:text-base">{formatINR(mainMrp)}</span>}
          </p>
          {/* key points: a light line of ticks on phones, chips from md */}
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 md:gap-2">
            {c.perks.map((p) => (
              <li key={p} className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 md:rounded-full md:bg-white/10 md:px-3.5 md:py-1.5 md:text-sm md:font-semibold md:text-white md:ring-1 md:ring-white/20">
                <Check className="size-3.5 text-brand-300 md:hidden" aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
          <Link href={c.phoneFinder ? "#find-your-phone" : c.buyBox ? "#buy" : `/product/${main.slug}`} className="btn mt-1 flex w-full justify-center bg-white px-6 py-3 text-[15px] text-brand-900 hover:bg-brand-50 md:mt-0 md:inline-flex md:w-auto md:self-start">
            {c.phoneFinder ? "Find your phone" : "Start designing"} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
      )}

      {/* choice cards: each opens the editor set up for that choice */}
      {c.choices && (
        <section aria-labelledby="choices-heading" className="mt-8 sm:mt-14">
          <h2 id="choices-heading" className="section-head text-center font-heading text-lg font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl lg:text-[28px]">
            {c.choices.heading}
          </h2>
          {/* 5 choices: 5 across on desktop; 2 or 3: a centred row of equal cards */}
          <ul className={`grid grid-gap ${c.choices.items.length >= 5 ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" : c.choices.items.length === 2 ? "mx-auto max-w-3xl sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {c.choices.items.map((it) => {
              const row = c.choices!.items.length < 5; // phones: photo beside the text
              const tone = it.tone === "rose" ? "text-[#C2185B]" : it.tone === "teal" ? "text-[#00897B]" : "text-brand";
              const wash = it.tone === "rose" ? "bg-[#FDF0F4]" : it.tone === "teal" ? "bg-[#EEF8F6]" : "bg-brand-50";
              return (
                <li key={it.title}>
                  <Link href={it.href} className={`card group flex h-full overflow-hidden p-2.5 transition-all hover:-translate-y-1 hover:shadow-lift sm:flex-col sm:p-4 ${row ? "items-center gap-3 sm:items-stretch sm:gap-0" : "flex-col"}`}>
                    {it.image ? (
                      <span className={`relative block aspect-square shrink-0 overflow-hidden rounded-xl bg-surface sm:w-auto sm:rounded-2xl ${row ? "w-24" : ""}`}>
                        <Image src={it.image} alt={it.title} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                      </span>
                    ) : (
                      // no photo: the key fact (e.g. "Jan → Dec") large on a soft tint
                      <span className={`flex shrink-0 items-center justify-center rounded-xl sm:aspect-[4/3] sm:w-auto sm:rounded-2xl ${row ? "aspect-square w-24" : "aspect-[4/3]"} ${wash}`}>
                        <span className={`text-center font-heading text-base font-bold sm:text-3xl ${tone}`}>{it.sub}</span>
                      </span>
                    )}
                    <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`flex items-baseline justify-between gap-2 sm:mt-4 ${row ? "" : "mt-3"}`}>
                      <span className={`font-heading text-base font-bold uppercase tracking-[0.03em] sm:text-xl ${tone}`}>{it.title}</span>
                      {it.price && <span className="shrink-0 text-xs font-semibold text-muted sm:text-sm">{it.price}</span>}
                    </span>
                    <span className="mt-0.5 flex-1 text-[13px] leading-snug text-muted sm:mt-1 sm:text-sm">{it.text}</span>
                    <span className={`mt-1.5 inline-flex items-center gap-1 self-end text-[13px] font-semibold sm:mt-3 sm:text-sm ${tone}`}>
                      {it.price ? "Design yours" : "View designs"} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {c.tryOn && (
        <div className="mt-8 sm:mt-14">
          <CollageTryOn />
        </div>
      )}

      {c.phoneFinder && (
        <div className="mt-8 sm:mt-14">
          <PhoneFinder products={products} />
        </div>
      )}

      {/* the shapes it comes in, shown with sample photos */}
      {c.shapes && (
        <section aria-labelledby="shapes-heading" className="mt-8 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:mt-14 sm:rounded-[2rem] sm:p-10">
          <h2 id="shapes-heading" className="text-center font-heading text-lg font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
            Pick your shape
          </h2>
          <ul className="mx-auto mt-4 grid max-w-3xl grid-cols-3 gap-2 sm:mt-6 sm:gap-8">
            {c.shapes.map((shape, i) => (
              <li key={shape}>
                {/* tapping a shape chooses it in the product section below */}
                <Link
                  href={`/collections/${c.slug}?shape=${shape}#buy`}
                  scroll={false}
                  className="group flex flex-col items-center gap-2 rounded-3xl p-1 sm:gap-3 sm:p-2 transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                >
                  <ShapedPhoto shape={shape} src={SAMPLE_PHOTOS[i % 3]} />
                  <span className="text-sm font-semibold text-ink group-hover:text-brand sm:text-[15px]">{shape === "circle" ? "Round" : shape === "heart" ? "Heart" : "Square"}</span>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand ring-1 ring-brand-200 group-hover:bg-brand group-hover:text-white">Choose</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* the main product's own buying section, as on its product page */}
      {c.buyBox && main && (
        <section id="buy" aria-labelledby="buy-heading" className={`scroll-mt-24 ${c.noBanner ? "mt-2" : "mt-8 sm:mt-14"}`}>
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
            {/* desktop: the photos stay in view while the options scroll beside them */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <ProductGallery images={main.images} name={main.name} product={main} />
            </div>
            <div className="space-y-5">
              <div>
                {/* without the banner, the product name is the page heading */}
                <BuyHeading asH1={!!c.noBanner}>{main.name}</BuyHeading>
                <p className="mt-2 text-sm text-muted">
                  ★ {main.rating.toFixed(1)} · {main.reviewCount} reviews
                </p>
                <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">{main.shortDescription}</p>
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
        <section aria-labelledby="tiers-heading" className="mt-8 sm:mt-14">
          <h2 id="tiers-heading" className="text-center font-heading text-lg font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
            Buy more, save more
          </h2>
          <ul className="mx-auto mt-4 grid max-w-4xl grid-cols-3 gap-2 sm:mt-6 sm:gap-5">
            {[{ min: 1, percentOff: 0 }, ...bulkTiers.slice().reverse()].map((t) => (
              <li key={t.min} className={`rounded-2xl p-3 text-center ring-1 sm:rounded-3xl sm:p-6 ${t.percentOff ? "bg-brand-900 text-white ring-brand-900" : "bg-white ring-line"}`}>
                <p className={`text-[10px] font-semibold uppercase tracking-[0.1em] sm:text-sm sm:tracking-[0.12em] ${t.percentOff ? "text-brand-300" : "text-muted"}`}>
                  {t.min === 1 ? "Any quantity" : `Buy ${t.min} or more`}
                </p>
                <p className="mt-1 font-heading text-xl font-bold tabular-nums sm:mt-2 sm:text-3xl">{formatINR(Math.round(fromPrice(main) * (1 - t.percentOff / 100)))}</p>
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
          <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">{c.intro.text}</p>
        </div>
        <ul className={`grid gap-2.5 sm:grid-cols-2 sm:gap-6 ${c.highlights.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {c.highlights.map((h) => {
            const Icon = ICONS[h.icon];
            return (
              <li key={h.title} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-3.5 sm:block sm:card sm:card-pad">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand sm:size-11 sm:rounded-2xl">
                  <Icon className="size-[18px] sm:size-5" aria-hidden="true" />
                </span>
                <span className="block">
                  <h3 className="font-heading text-base font-bold text-brand-900 sm:mt-4 sm:text-lg">{h.title}</h3>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted sm:mt-1 sm:text-sm">{h.text}</p>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {c.details && main && <ProductDetailRows rows={detailsFor(main)} images={main.images} name={main.name} />}

      {/* specifications: points beside a photo */}
      {c.specs && (
        <section aria-labelledby="specs-heading" className="mb-8 sm:mb-14">
          <h2 id="specs-heading" className="section-head text-center font-heading text-lg font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl lg:text-[28px]">
            {c.specs.title}
          </h2>
          <div className="grid items-center gap-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:gap-6 sm:rounded-[2rem] sm:p-10 md:grid-cols-2 md:gap-10">
            <ul className="space-y-4 sm:space-y-6">
              {c.specs.items.map((it) => (
                <li key={it.title}>
                  <h3 className="font-heading text-base font-bold uppercase tracking-[0.03em] text-brand-900 sm:text-lg">{it.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted sm:mt-1.5 sm:text-[15px]">{it.text}</p>
                </li>
              ))}
            </ul>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl sm:aspect-square sm:rounded-3xl">
              <Image src={c.specs.image} alt="" fill sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" />
            </div>
          </div>
        </section>
      )}

      {/* numbered parts diagram */}
      {c.parts && (
        <section aria-labelledby="parts-heading" className="mb-8 sm:mb-14">
          <div className="grid items-center gap-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:gap-6 sm:rounded-[2rem] sm:p-10 md:grid-cols-2 md:gap-10">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl sm:aspect-square sm:rounded-3xl">
              <Image src={c.parts.image} alt="The back of the canvas frame" fill sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" />
              {c.parts.items.map((it, i) => (
                <span
                  key={it.title}
                  className="absolute flex size-7 -translate-x-1/2 sm:size-9 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-brand-900 font-heading text-sm font-bold text-white shadow-lift"
                  style={{ left: `${it.x}%`, top: `${it.y}%` }}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <div>
              <h2 id="parts-heading" className="font-heading text-lg font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl">
                {c.parts.title}
              </h2>
              <ol className="mt-3 space-y-3 sm:mt-5 sm:space-y-5">
                {c.parts.items.map((it, i) => (
                  <li key={it.title} className="flex gap-3 sm:gap-4">
                    <span className="flex size-7 shrink-0 text-xs sm:size-9 sm:text-sm items-center justify-center rounded-full bg-brand-900 font-heading text-sm font-bold text-white">{i + 1}</span>
                    <span>
                      <span className="block font-heading text-base font-bold uppercase tracking-[0.03em] text-brand-900 sm:text-lg">{it.title}</span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-muted sm:mt-1 sm:text-[15px]">{it.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* how it goes up */}
      {c.install && (
        <section aria-labelledby="install-heading" className="mb-8 sm:mb-14">
          <div className="grid items-center gap-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:gap-6 sm:rounded-[2rem] sm:p-10 md:grid-cols-2 md:gap-10">
            <div>
              <h2 id="install-heading" className="font-heading text-lg font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl">
                {c.install.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">{c.install.text}</p>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl sm:aspect-square sm:rounded-3xl">
              <Image src={c.install.image} alt="" fill sizes="(max-width: 768px) 100vw, 45vw" className="object-cover" />
            </div>
          </div>
        </section>
      )}

      {/* more info */}
      {c.moreInfo && (
        <section aria-labelledby="more-info-heading" className="mx-auto mb-10 max-w-4xl text-center sm:mb-14">
          <h2 id="more-info-heading" className="font-heading text-xl font-bold uppercase tracking-[0.04em] text-brand-900 sm:text-2xl lg:text-[28px]">
            More info
          </h2>
          <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">{c.moreInfo.text}</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-left sm:mt-6 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-3">
            {c.moreInfo.bullets.map((b) => (
              <li key={b} className="flex items-center gap-2 text-sm text-ink sm:text-[15px]">
                <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* how to order */}
      <section aria-labelledby="steps-heading" className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-200 sm:rounded-[2rem] sm:p-10">
        <h2 id="steps-heading" className="font-heading text-lg font-bold text-brand-900 sm:text-center sm:text-2xl">
          Order in 3 simple steps
        </h2>
        <ol className="mt-3 grid gap-2.5 sm:mt-8 sm:grid-cols-3 sm:gap-6">
          {c.steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3 sm:flex-col sm:text-center">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-900 font-heading text-sm font-bold text-white sm:size-12 sm:text-lg">{i + 1}</span>
              <span className="text-sm font-semibold text-ink sm:text-[15px]">{s}</span>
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
          <p className="shrink-0 text-sm text-muted">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>
        <div className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* promise */}
      <ul className="grid divide-y divide-line rounded-2xl bg-surface sm:grid-cols-3 sm:gap-6 sm:divide-y-0 sm:bg-transparent">
        {[
          { Icon: Truck, t: "Free shipping", d: "On every order over ₹499, all over India." },
          { Icon: RotateCcw, t: "30-day easy returns", d: "Not happy? We reprint or refund, no questions asked." },
          { Icon: BadgeCheck, t: "Quality checked", d: "Every piece is checked by hand before it's packed." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="flex items-start gap-3 px-4 py-3 sm:gap-4 sm:rounded-2xl sm:bg-surface sm:p-5">
            <Icon className="mt-0.5 size-5 shrink-0 text-brand sm:size-6" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-ink sm:text-base">{t}</span>
              <span className="block text-[13px] text-muted sm:text-sm">{d}</span>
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
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-sm font-semibold text-ink sm:px-5 sm:py-4 sm:text-[15px] hover:bg-brand-50/50 [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="px-4 pb-3.5 text-sm text-muted sm:px-5 sm:pb-4">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* closing call to action */}
      {c.finalCta && (
        <section aria-labelledby="final-cta-heading" className="rounded-2xl bg-brand-900 px-5 py-8 text-center text-white sm:rounded-[2rem] sm:px-10 sm:py-14">
          <h2 id="final-cta-heading" className="text-balance font-heading text-[22px] font-bold text-white sm:text-3xl lg:text-4xl">
            {c.finalCta.title}
          </h2>
          <p className="mt-2 text-sm text-white/70 sm:text-base">{c.finalCta.text}</p>
          <Link href={c.finalCta.href} className="btn mt-5 inline-flex bg-white px-5 py-2.5 text-sm text-brand-900 hover:bg-brand-50 sm:mt-6 sm:px-7 sm:py-3 sm:text-[15px]">
            {c.finalCta.button} <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      )}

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
  const cls = "font-heading text-[22px] font-bold leading-tight text-brand-900 sm:text-[30px] lg:text-4xl";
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
