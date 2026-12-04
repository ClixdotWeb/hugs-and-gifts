"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, useReducedMotion, type Transition } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CarouselCategory, CarouselProduct } from "@/data/category-carousel";
import { cn, formatINR } from "@/lib/format";
import { useQueryString } from "@/lib/use-query";

/** Soft rose accent used for dots and arrow buttons (decorative, non-text). */
const ACCENT = "#E8637A";
const SPRING: Transition = { type: "spring", stiffness: 260, damping: 26 };
const PANEL_SPRING: Transition = { type: "spring", stiffness: 230, damping: 28, mass: 0.9 };

/**
 * "Shop by Category" carousel.
 * - Grid: all categories in one static frame (wrapping, centred rows).
 * - Hover/focus: tile lifts, scales, tilts; neighbours step aside; count + → appear.
 * - Select: tile flies up and grows into a category panel (shared layout via layoutId),
 *   other tiles fade/slide down (staggered). Esc, "← All categories" or browser Back reverse it.
 * - URL: ?category=<slug> (shallow; works with Back and is shareable).
 * - Mobile: opened category is a full-screen sheet sliding up.
 */
export function CategoryCarousel({ categories, products }: { categories: CarouselCategory[]; products: Record<string, CarouselProduct[]> }) {
  const reduce = useReducedMotion();
  const qs = useQueryString();
  const selectedSlug = new URLSearchParams(qs).get("category");
  const selected = categories.find((c) => c.slug === selectedSlug) ?? null;
  const selectedIndex = selected ? categories.indexOf(selected) : -1;

  const [hovered, setHovered] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const pushedRef = useRef(false);
  const tileRefs = useRef<Record<string, HTMLButtonElement | null>>({});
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
    params.set("category", slug);
    window.history.pushState(window.history.state, "", `${window.location.pathname}?${params.toString()}`);
    pushedRef.current = true;
    setHovered(null);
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

          <div className="grid grid-cols-[minmax(0,1fr)]">
            {/* Row — always rendered so tiles can animate back to their exact spot */}
            <div className="min-w-0 [grid-area:1/1]">
              <Row
                categories={categories}
                selectedIndex={selectedIndex}
                hovered={hovered}
                setHovered={setHovered}
                onOpen={open}
                tileRefs={tileRefs}
                reduce={!!reduce}
                sharedLayout={!isMobile}
              />
            </div>

            {/* Desktop/tablet: panel grows out of the tile, in place of the row */}
            {!isMobile && (
              <AnimatePresence>
                {selected && (
                  <div className="min-w-0 [grid-area:1/1]" key={selected.slug}>
                    <CategoryPanel category={selected} products={products[selected.slug] ?? []} onClose={close} variant="inline" />
                  </div>
                )}
              </AnimatePresence>
            )}
          </div>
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

/* ───────────────────────── Static grid of tiles ───────────────────────── */

function Row({
  categories,
  selectedIndex,
  hovered,
  setHovered,
  onOpen,
  tileRefs,
  sharedLayout,
}: {
  categories: CarouselCategory[];
  selectedIndex: number;
  hovered: number | null;
  setHovered: (i: number | null) => void;
  onOpen: (slug: string) => void;
  tileRefs: React.RefObject<Record<string, HTMLButtonElement | null>>;
  reduce: boolean;
  sharedLayout: boolean;
}) {
  const isOpen = selectedIndex >= 0;

  return (
    <div aria-hidden={isOpen} className={cn(isOpen && "pointer-events-none")}>
      {/* All categories in one frame: centred, wrapping rows (3 / 4 / 5 / 7 per row). */}
      <ul
        aria-label="Categories"
        onMouseLeave={() => setHovered(null)}
        className="flex flex-wrap justify-center gap-x-4 gap-y-6 px-1 pb-2 pt-3 sm:gap-x-5 sm:gap-y-8"
      >
        {categories.map((c, i) => {
          // neighbours on either side step aside a little while a tile is hovered
          let shift = 0;
          if (hovered !== null && !isOpen) {
            if (i === hovered - 1) shift = -10;
            else if (i === hovered + 1) shift = 10;
          }
          const isSel = i === selectedIndex;
          const away = isOpen && !isSel;
          return (
            <motion.li
              key={c.slug}
              className="relative w-[calc((100%-2rem)/3)] sm:w-[calc((100%-3.75rem)/4)] md:w-[calc((100%-5rem)/5)] lg:w-[calc((100%-7.5rem)/7)]"
              style={{ zIndex: hovered === i ? 20 : 1 }}
              animate={{ x: shift, opacity: away ? 0 : 1, y: away ? 28 : 0 }}
              transition={{ ...SPRING, delay: away ? 0.04 * Math.abs(i - selectedIndex) : 0 }}
            >
              {isSel && sharedLayout ? (
                // keeps the gap while the tile lives inside the open panel
                <div className="aspect-square w-full" aria-hidden="true" />
              ) : (
                <Tile
                  category={c}
                  hovered={hovered === i}
                  sharedLayout={sharedLayout}
                  setRef={(el) => {
                    tileRefs.current[c.slug] = el;
                  }}
                  onHover={(on) => setHovered(on ? i : null)}
                  onSelect={() => onOpen(c.slug)}
                />
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

/* ───────────────────────── Tile ───────────────────────── */

function Tile({
  category,
  hovered,
  sharedLayout,
  setRef,
  onHover,
  onSelect,
}: {
  category: CarouselCategory;
  hovered: boolean;
  sharedLayout: boolean;
  setRef: (el: HTMLButtonElement | null) => void;
  onHover: (on: boolean) => void;
  onSelect: () => void;
}) {
  return (
    <motion.button
      ref={setRef}
      type="button"
      layoutId={sharedLayout ? `cat-${category.slug}` : undefined}
      onClick={onSelect}
      onHoverStart={() => onHover(true)}
      onHoverEnd={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      aria-label={`Open ${category.name}, ${category.itemCount} gifts`}
      animate={hovered ? { scale: 1.15, y: -12, rotate: -4 } : { scale: 1, y: 0, rotate: 0 }}
      className={cn(
        "relative block aspect-square w-full overflow-hidden rounded-[20px] bg-white outline-offset-4 transition-shadow duration-300",
        hovered ? "shadow-[0_22px_40px_-12px_rgba(91,26,46,0.45)]" : "shadow-[0_6px_16px_-8px_rgba(91,26,46,0.25)]",
      )}
      style={{ borderRadius: 20 }}
    >
      <motion.div layout className="absolute inset-0">
        <Image src={category.image} alt="" fill sizes="(min-width: 1024px) 200px, (min-width: 640px) 25vw, 33vw" draggable={false} className="object-cover" />
      </motion.div>
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent px-2 pb-2.5 pt-8 text-center">
        <span className="block text-[12px] font-medium leading-tight text-white sm:text-[14px]">{category.name}</span>
        <AnimatePresence initial={false}>
          {hovered && (
            <motion.span
              className="mt-1.5 flex items-center justify-center gap-1.5 overflow-hidden"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span className="text-[11px] text-white/90">{category.itemCount} gifts</span>
              <span className="flex size-5 items-center justify-center rounded-full text-white" style={{ background: ACCENT }} aria-hidden="true">
                <ArrowRight className="size-3" />
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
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
      <motion.div layout className="absolute inset-0">
        <Image src={category.image} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/10" />
      <motion.div className="absolute inset-x-0 bottom-0 p-5 sm:p-8" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.2, ...SPRING }}>
        <h3 ref={headingRef} id={headingId} tabIndex={-1} className="font-display text-4xl font-semibold text-white outline-none sm:text-5xl">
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
          <motion.div layoutId={`cat-${category.slug}`} className="relative h-[240px] overflow-hidden bg-white sm:h-[300px]" style={{ borderRadius: 24 }} transition={PANEL_SPRING}>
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
