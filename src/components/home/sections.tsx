import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarHeart,
  Gift,
  HeartHandshake,
  Palette,
  Printer,
} from "lucide-react";
import { brand, whatsappLink } from "@/config/brand";
import { bulkTiers } from "@/lib/pricing";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { categories } from "@/data/categories";
import { StatCounter } from "@/components/ui/StatCounter";

/**
 * Spacing system (see globals.css): every section uses `section-y`, headings `section-head`,
 * grids `grid-gap`, large banners `panel`, cards `card-pad`.
 */

/** Shared heading block so every section header is spaced and aligned the same way. */
function SectionHeading({ id, eyebrow, title, text, center = false }: { id: string; eyebrow?: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={`section-head ${center ? "text-center" : ""}`}>
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h2 id={id} className="section-title">
        {title}
      </h2>
      {text && <p className={`mt-2 max-w-2xl text-[15px] text-muted ${center ? "mx-auto" : ""}`}>{text}</p>}
    </div>
  );
}

/* 1. Trust strip — shown as frosted chips at the top of the hero */
export function TrustStrip() {
  const items = [
    { icon: CalendarHeart, text: `Trusted since ${brand.foundedYear}` },
    { icon: Printer, text: `${brand.trust.photosPrinted} photos printed` },
    { icon: Palette, text: "Premium materials" },
    { icon: BadgeCheck, text: "Professional printing" },
  ];
  return (
    <ul className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:mb-10 sm:flex-wrap sm:justify-center sm:px-0" aria-label="Why customers trust us">
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="flex shrink-0 items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-xs font-semibold text-brand-900 shadow-soft backdrop-blur sm:text-sm">
          <Icon className="size-4 text-brand" aria-hidden="true" />
          {text}
        </li>
      ))}
    </ul>
  );
}

/* Shop by category — quick visual navigation under the hero */
export function ShopByCategory() {
  const list = categories.filter((c) => c.kind === "category" || c.slug === "gifting");
  return (
    <section className="container-x section-y pb-0 sm:pb-0" aria-labelledby="shop-by-cat">
      <SectionHeading id="shop-by-cat" title="Shop by category" center />
      <ul className="no-scrollbar grid-gap -mx-4 flex overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-6 sm:overflow-visible sm:px-0 lg:grid-cols-11">
        {list.map((c) => (
          <li key={c.slug} className="w-20 shrink-0 sm:w-auto">
            <Link href={`/category/${c.slug}`} className="group flex flex-col items-center gap-3 text-center">
              <span className="relative block size-20 overflow-hidden rounded-full bg-brand-100 shadow-soft ring-4 ring-brand-100 transition-all group-hover:ring-brand-300 sm:size-24">
                <Image src={`/placeholders/category-${c.slug}.webp`} alt="" fill sizes="96px" className="object-cover transition-transform duration-300 group-hover:scale-110" />
              </span>
              <span className="text-xs font-semibold leading-tight text-ink group-hover:text-brand sm:text-[13px]">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 6. Gift finder banner */
const occasions = [
  { v: "birthday", l: "🎂 Birthday" },
  { v: "anniversary", l: "💞 Anniversary" },
  { v: "valentines", l: "❤️ Valentine's" },
  { v: "mothers-day", l: "🌷 Mother's Day" },
  { v: "housewarming", l: "🏡 Housewarming" },
  { v: "baby", l: "🍼 New baby" },
];

export function GiftFinderBanner() {
  return (
    <section className="container-x section-y" aria-labelledby="gift-finder-heading">
      <div className="panel relative overflow-hidden bg-gradient-to-br from-brand-100 via-brand-50 to-white ring-1 ring-brand-200">
        <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-brand-200/60 blur-2xl" aria-hidden="true" />
        <div className="relative grid grid-gap lg:grid-cols-2 lg:items-center">
          <div>
            <p className="eyebrow mb-2 flex items-center gap-2">
              <Gift className="size-4" aria-hidden="true" /> Gift Finder
            </p>
            <h2 id="gift-finder-heading" className="section-title">
              Stuck on what to give? We&apos;ll help you pick.
            </h2>
            <p className="mt-3 max-w-lg text-[15px] text-muted">
              Choose the occasion, who it&apos;s for and your budget, and get a shortlist of gifts they&apos;ll actually keep.
            </p>
            <Link href="/gift-finder" className="btn-primary mt-6 px-6 py-3">
              Take the 3-step quiz <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-ink">Or jump straight in:</p>
            <ul className="flex flex-wrap gap-3">
              {occasions.map((o) => (
                <li key={o.v}>
                  <Link
                    href={`/gift-finder?occasion=${o.v}`}
                    className="block rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-soft ring-1 ring-brand-200 transition-colors hover:bg-brand hover:text-white hover:ring-brand"
                  >
                    {o.l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 7. Service highlights */
export function ServiceHighlights() {
  const items = [
    { title: "Easy returns", text: "Something not right? Request a reprint or refund from your account in two taps." },
    { title: "Express delivery", text: "Need it sooner? Choose express at checkout and we'll put your order first in the queue." },
    { title: "Quality assurance", text: "Every piece is checked by hand for colour, alignment and finish before it's packed." },
  ];
  return (
    <section className="container-x py-16 sm:py-24" aria-labelledby="service-heading">
      <SectionHeading id="service-heading" eyebrow="Our promise" title="Looked after from upload to doorstep" center />
      {/* no boxes or icons: three columns divided by hairlines (stacked with rules on phones) */}
      <ul className="mx-auto grid max-w-5xl divide-y divide-line text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {items.map(({ title, text }) => (
          <li key={title} className="px-4 py-7 sm:px-8 sm:py-2">
            <h3 className="text-[24px] leading-tight">{title}</h3>
            <p className="mx-auto mt-2 max-w-[17rem] text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* 8. Homegrown brand story */
export function BrandStory() {
  return (
    <section className="container-x section-y" aria-labelledby="story-heading">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr] lg:gap-20">
        {/* photo collage (below the story text until the two sit side by side on desktop) */}
        <div className="relative order-2 mx-auto grid w-full lg:order-1 max-w-md grid-cols-2 gap-3 sm:gap-4 lg:max-w-[560px]">
          {["wall-photo-frames", "home-decoratives", "photo-albums-prints", "desk-decoratives"].map((slug) => (
            <div key={slug} className="relative aspect-square overflow-hidden rounded-3xl bg-brand-100 shadow-soft">
              <Image src={`/placeholders/category-${slug}.webp`} alt="" fill sizes="(min-width: 1024px) 280px, 45vw" className="object-cover" />
            </div>
          ))}
          <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-lift ring-1 ring-brand-200">
            <HeartHandshake className="size-4 text-brand" aria-hidden="true" /> Made with love
          </span>
        </div>

        {/* story */}
        <div className="order-1 mx-auto max-w-md lg:order-2 lg:mx-0 lg:max-w-[520px]">
          <p className="eyebrow">Homegrown</p>
          <h2 id="story-heading" className="mt-2.5 font-heading text-2xl font-bold leading-[1.15] text-brand-900 sm:mt-3 sm:text-[34px] lg:text-[46px]">
            Made in our own studio, by people who love a good photo.
          </h2>
          <span className="mt-5 block h-px w-16 bg-brand-500/50 sm:mt-6" aria-hidden="true" />
          <p className="mt-5 text-[15px] leading-[1.7] text-muted sm:mt-6 sm:text-[17px] sm:leading-[1.75]">
            We started in <span className="font-semibold text-brand-900">{brand.foundedYear}</span> with one printer and a simple idea: the photos on your phone deserve a life outside it. Today our
            team prints, cuts, frames and packs every order in-house, so we can stand behind each one.
          </p>
        </div>
      </div>
    </section>
  );
}

/* 9. Stats band */
export function StatsBand() {
  return (
    <section className="container-x section-y" aria-label="Our numbers">
      {/* cells separated by hairlines (the 1px gaps show the border colour): 2×2 on phones, 4 across from md */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[2rem] bg-brand-200 ring-1 ring-brand-200 md:grid-cols-4">
        {brand.stats.map((s) => (
          <div key={s.label} className="flex items-center justify-center bg-brand-50 px-3 py-7 sm:py-10">
            <StatCounter value={s.value} suffix={s.suffix} label={s.label} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* 10. Vision / mission */
export function Vision() {
  return (
    <section className="container-x section-y text-center" aria-labelledby="vision-heading">
      <div className="mx-auto max-w-4xl">
        {/* solid quote mark (filled, not outlined) */}
        <svg viewBox="0 0 50 40" className="mx-auto h-10 w-12 text-brand-300 sm:h-12 sm:w-14" fill="currentColor" aria-hidden="true">
          <path d="M13 2C7.5 2 3 6.5 3 12c0 5.2 4 9.4 9 9.9-.6 5.6-3.4 10.4-8.5 14.6C14 33 22.5 24 22.9 12.6L23 12C23 6.5 18.5 2 13 2Z" />
          <path d="M39 2c-5.5 0-10 4.5-10 10 0 5.2 4 9.4 9 9.9-.6 5.6-3.4 10.4-8.5 14.6C40 33 48.5 24 48.9 12.6L49 12C49 6.5 44.5 2 39 2Z" />
        </svg>
        <h2 id="vision-heading" className="eyebrow mt-6 font-sans">
          Our vision
        </h2>
        <p className="mx-auto mt-4 max-w-3xl text-balance font-heading text-xl font-medium leading-[1.4] text-brand-900 sm:mt-5 sm:text-[26px] sm:leading-[1.3] lg:text-[34px]">
          To make beautifully printed, personal things easy for everyone, so the moments that matter get a place in your home, not just your
          camera roll.
        </p>
        <span className="mx-auto mt-8 block h-px w-16 bg-brand-500/50" aria-hidden="true" />
      </div>
    </section>
  );
}

/* 11. Bulk orders */
export function BulkOrders() {
  const [big, small] = [...bulkTiers].sort((x, y) => y.min - x.min);
  const facts = [
    { value: `${big.percentOff}%`, label: `off ${big.min}+ pieces` },
    { value: `${small.percentOff}%`, label: `off ${small.min}+ pieces` },
    { value: "< 1 hr", label: "typical quote time" },
  ];
  return (
    <section className="container-x section-y" aria-labelledby="bulk-heading">
      <div className="relative isolate grid overflow-hidden rounded-[2rem] bg-brand-900 text-white lg:grid-cols-[1.1fr_0.9fr]">
        {/* photo: on top on phones, filling the right side on desktop; fades into the maroon */}
        <div className="relative h-56 sm:h-72 lg:order-2 lg:h-auto">
          <Image src="/placeholders/category-gifting.webp" alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/20 to-transparent lg:bg-gradient-to-r lg:from-brand-900 lg:via-brand-900/25" aria-hidden="true" />
        </div>

        <div className="relative px-6 pb-10 pt-2 sm:px-12 sm:pb-14 lg:py-16 lg:pl-16 lg:pr-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200 sm:text-xs sm:tracking-[0.24em]">Corporate &amp; bulk orders</p>
          <h2 id="bulk-heading" className="mt-2.5 font-heading text-[26px] font-bold leading-[1.1] text-white sm:mt-3 sm:text-[38px] lg:text-[52px]">
            Need bulk quantities?
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
            Corporate gifts, event giveaways and school orders. Get volume pricing and one dedicated contact from quote to delivery.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href={whatsappLink(`Hi ${brand.name}, I'd like a quote for a bulk order. Product: ___ Quantity: ___ Needed by: ___`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn bg-white px-6 py-3 text-brand-900 hover:bg-brand-50"
            >
              <WhatsAppIcon className="size-5" />
              Get a quote on WhatsApp
            </a>
            <a href={`mailto:${brand.email}?subject=Bulk%20order%20enquiry`} className="text-sm font-semibold text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white">
              or email us
            </a>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
            {facts.map((f) => (
              <div key={f.label} className="px-4 first:pl-0 sm:px-6">
                <dt className="sr-only">{f.label}</dt>
                <dd>
                  <span className="block font-sans text-[24px] font-bold leading-none tracking-tight text-white sm:text-[30px]">{f.value}</span>
                  <span className="mt-2 block text-xs leading-snug text-white/70 sm:text-sm">{f.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}


