"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Transition } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CarouselCategory, CarouselProduct } from "@/data/category-carousel";
import { cn, formatINR } from "@/lib/format";
import { useQueryString } from "@/lib/use-query";

const SPRING: Transition = { type: "spring", stiffness: 260, damping: 26 };
const PANEL_SPRING: Transition = { type: "spring", stiffness: 230, damping: 28, mass: 0.9 };

/**
 * "Shop by Category" carousel.
 * - All categories as small circles in one row (scrolls sideways on phones and small tablets).
 * - Hover/focus draws a ring around a circle. On tablet/desktop a click goes straight to the category page;
 *   on phones it opens the category in a sheet sliding up (the chosen circle keeps its ring).
 * - URL: ?category=<slug> (shallow; works with Back and is shareable).
 * - Mobile: opened category is a full-screen sheet sliding up.
 */
export function CategoryCarousel({ categories, products }: { categories: CarouselCategory[]; products: Record<string, CarouselProduct[]> }) {
  const qs = useQueryString();
  const selectedSlug = new URLSearchParams(qs).get("category");
  const selected = categories.find((c) => c.slug === selectedSlug) ?? null;

  const [isMobile, setIsMobile] = useState(false);
  const pushedRef = useRef(false);
  const tileRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const lastSelected = useRef<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const set = () => setIsMobile(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  /* ── open / close (URL is the source of truth) ── */
  const open = useCallback((slug: string) => {
    const params = new URLSearchParams(window.location.search);
    const already = params.has("category");
    params.set("category", slug);
    const url = `${window.location.pathname}?${params.toString()}`;
    if (already) {
      window.history.replaceState(window.history.state, "", url);
    } else {
      window.history.pushState(window.history.state, "", url);
      pushedRef.current = true;
    }
  }, []);

  const close = useCallback(() => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
      return;
    }
    const params = new URLSearchParams(window.location.search);
    params.delete("category");
    const q = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
  }, []);

  // Esc closes; focus returns to the tile that opened the panel.
  useEffect(() => {
    if (selected) {
      lastSelected.current = selected.slug;
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
    if (lastSelected.current) {
      const slug = lastSelected.current;
      lastSelected.current = null;
      setTimeout(() => tileRefs.current[slug]?.focus({ preventScroll: true }), 650);
    }
  }, [selected, close]);

  // Lock page scroll behind the mobile sheet.
  useEffect(() => {
    if (!(selected && isMobile)) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [selected, isMobile]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <LayoutGroup id="category-carousel">
        <div className="relative">
          {/* Heading — same layout as the other homepage sections */}
          <div className="section-head">
            <p className="eyebrow mb-2">Explore the studio</p>
            <h2 id="shop-by-category" className="section-title">
              Shop by Category
            </h2>
            <p className="mt-2 max-w-2xl text-[15px] text-muted">Find the perfect hug in a box.</p>
          </div>

          {/* one row of circles: desktop/tablet go straight to the category page, phones open the sheet below */}
          <Row categories={categories} selectedSlug={isMobile ? (selected?.slug ?? null) : null} onOpen={open} tileRefs={tileRefs} />
        </div>

        {/* Mobile: full-screen sheet sliding up from the bottom */}
        {isMobile && (
          <AnimatePresence>
            {selected && (
              <motion.div key="sheet-backdrop" className="fixed inset-0 z-[70] bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} aria-hidden="true" />
            )}
            {selected && (
              <motion.div
                key={`sheet-${selected.slug}`}
                className="fixed inset-x-0 bottom-0 top-6 z-[71] overflow-y-auto rounded-t-[28px] bg-white"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={PANEL_SPRING}
              >
                <CategoryPanel category={selected} products={products[selected.slug] ?? []} onClose={close} variant="sheet" />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </LayoutGroup>
    </MotionConfig>
  );
}

/* ───────────────────────── Row of circles ───────────────────────── */

function Row({
  categories,
  selectedSlug,
  onOpen,
  tileRefs,
}: {
  categories: CarouselCategory[];
  selectedSlug: string | null;
  onOpen: (slug: string) => void;
  tileRefs: React.RefObject<Record<string, HTMLAnchorElement | null>>;
}) {
  return (
    // phones / small tablets: one row that scrolls sideways; from lg every circle fits in one row
    <ul
      aria-label="Categories"
      className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 pt-2 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:gap-x-2 lg:overflow-visible lg:px-0 lg:[grid-template-columns:repeat(var(--n),minmax(0,1fr))] xl:gap-x-4"
      style={{ "--n": categories.length } as React.CSSProperties}
    >
      {categories.map((c) => (
        <li key={c.slug} className="w-[76px] shrink-0 sm:w-[88px] lg:w-auto">
          <CircleTile
            category={c}
            selected={c.slug === selectedSlug}
            setRef={(el) => {
              tileRefs.current[c.slug] = el;
            }}
            onSelect={() => onOpen(c.slug)}
          />
        </li>
      ))}
    </ul>
  );
}

/* ───────────────────────── Circle ───────────────────────── */

function CircleTile({
  category,
  selected,
  setRef,
  onSelect,
}: {
  category: CarouselCategory;
  selected: boolean;
  setRef: (el: HTMLAnchorElement | null) => void;
  onSelect: () => void;
}) {
  const gradId = `ring-${category.slug}`;
  return (
    <Link
      ref={setRef}
      href={`/category/${category.slug}`}
      onClick={(e) => {
        // phones: open the quick sheet instead of leaving the page
        if (window.matchMedia("(max-width: 639px)").matches) {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-current={selected ? "true" : undefined}
      aria-label={`${category.name}, ${category.itemCount} gifts`}
      className="group flex w-full flex-col items-center gap-2.5 rounded-2xl text-center outline-none"
    >
      <span className="relative block aspect-square w-full max-w-[96px]">
        {/* the ring that draws itself around the circle (starts at the top, runs clockwise) */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[7%] size-[114%] -rotate-90 overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#cf3a79" />
              <stop offset="1" stopColor="#f4afc6" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="48" fill="none" stroke="#f9ccda" strokeWidth="1" opacity="0.6" />
          <circle
            cx="50"
            cy="50"
            r="48"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            className={cn(
              "transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none",
              selected ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1] group-hover:[stroke-dashoffset:0] group-focus-visible:[stroke-dashoffset:0]",
            )}
          />
        </svg>
        <span
          className={cn(
            "absolute inset-0 overflow-hidden rounded-full bg-brand-100 transition-shadow duration-500",
            selected ? "shadow-[0_12px_24px_-10px_rgba(207,58,121,0.55)]" : "shadow-[0_6px_14px_-8px_rgba(91,26,46,0.35)]",
          )}
        >
          <Image
            src={category.image}
            alt=""
            fill
            sizes="96px"
            draggable={false}
            className={cn(
              "object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 motion-reduce:transition-none",
              selected && "scale-110",
            )}
          />
        </span>
      </span>
      <span
        className={cn(
          "text-[11.5px] leading-tight transition-colors duration-300 sm:text-[12.5px]",
          selected ? "font-bold text-brand-500" : "font-semibold text-brand-900 group-hover:text-brand-500",
        )}
      >
        {category.name}
      </span>
    </Link>
  );
}

/* ───────────────────────── Opened category ───────────────────────── */

function CategoryPanel({
  category,
  products,
  onClose,
  variant,
}: {
  category: CarouselCategory;
  products: CarouselProduct[];
  onClose: () => void;
  variant: "inline" | "sheet";
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const t = setTimeout(() => headingRef.current?.focus({ preventScroll: variant === "inline" }), variant === "sheet" ? 350 : 200);
    return () => clearTimeout(t);
  }, [variant]);

  const headingId = `cat-panel-${category.slug}`;
  const hero = (
    <>
      <div className="absolute inset-0">
        <Image src={category.image} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/10" />
      <motion.div className="absolute inset-x-0 bottom-0 p-5 sm:p-8" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.2, ...SPRING }}>
        <h3 ref={headingRef} id={headingId} tabIndex={-1} className="font-display text-[28px] font-semibold leading-tight text-white outline-none sm:text-4xl lg:text-5xl">
          {category.name}
        </h3>
        <p className="mt-1 text-sm font-medium text-white/85">{category.itemCount} gifts to personalise</p>
      </motion.div>
    </>
  );

  return (
    <div
      role={variant === "sheet" ? "dialog" : "region"}
      aria-modal={variant === "sheet" ? true : undefined}
      aria-labelledby={headingId}
      className={cn(variant === "sheet" ? "p-4 pb-10" : "relative z-10")}
    >
      <div className="relative">
        {variant === "inline" ? (
          <motion.div
            className="relative h-[240px] overflow-hidden rounded-[24px] bg-white sm:h-[300px]"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={PANEL_SPRING}
          >
            {hero}
          </motion.div>
        ) : (
          <div className="relative h-[220px] overflow-hidden rounded-[22px]">{hero}</div>
        )}

        <motion.div className="absolute left-4 top-4 flex gap-2 sm:left-6 sm:top-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.25 }}>
          <button type="button" onClick={onClose} className="flex items-center gap-1.5 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-brand-900 shadow-soft hover:bg-white">
            <ArrowLeft className="size-4" aria-hidden="true" /> All categories
          </button>
        </motion.div>
        {variant === "sheet" && (
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/95 text-brand-900 shadow-soft">
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* products */}
      <motion.ul
        className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4"
        initial="hidden"
        animate="show"
        exit="hidden"
        variants={{ hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } }, show: { transition: { staggerChildren: 0.06, delayChildren: 0.28 } } }}
      >
        {products.map((p) => (
          <motion.li
            key={p.slug}
            variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
            className="group flex flex-col rounded-[20px] bg-white p-2 shadow-[0_6px_18px_-10px_rgba(91,26,46,0.3)] ring-1 ring-black/5"
          >
            <Link href={`/product/${p.slug}`} className="relative block aspect-square overflow-hidden rounded-[14px] bg-[#F7F7F5]">
              <Image src={p.image} alt="" fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </Link>
            <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3">
              <Link href={`/product/${p.slug}`} className="line-clamp-2 text-sm font-semibold leading-snug text-ink hover:text-brand">
                {p.name.replace(/\s*\((?:pack|set) of \d+\)\s*$/i, "")}
              </Link>
              <p className="mb-3 mt-1 text-sm">
                <span className="font-bold tabular-nums text-brand-900">
                  {p.fromLabel && "From "}
                  {formatINR(p.price)}
                </span>
                {p.mrp && <span className="ml-1.5 text-xs text-muted line-through">{formatINR(p.mrp)}</span>}
              </p>
              {/* pinned to the card bottom so buttons line up across a row; one line at every width */}
              <Link
                href={`/product/${p.slug}`}
                aria-label={`Personalise ${p.name} and add to cart`}
                className="btn-primary mt-auto h-10 w-full whitespace-nowrap px-3 text-[13px]"
              >
                <span className="sm:hidden">Personalise</span>
                <span className="hidden sm:inline">Personalise &amp; add to cart</span>
              </Link>
            </div>
          </motion.li>
        ))}
      </motion.ul>

      <motion.div className="mt-6 flex justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.5 }}>
        <Link href={`/category/${category.slug}`} className="btn-outline px-6 py-2.5">
          See all {category.itemCount} {category.name} gifts <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </motion.div>
    </div>
  );
}
