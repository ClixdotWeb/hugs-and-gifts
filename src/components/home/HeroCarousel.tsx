"use client";

import Image from "next/image";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

export interface HeroSlide {
  /** short line shown bottom-left */
  text: string;
  image: string;
  /** alt text — the photos are decorative mood images, so usually "" */
  alt?: string;
}

const INTERVAL = 6000;

/**
 * Full-bleed photo hero: big brand headline, short copy bottom-left, two calls to action
 * bottom-right. Background photos cross-fade (autoplay, swipe, dots, pause — WCAG 2.2.2).
 * The floating nav pill overlaps the top of this panel (see -mt on the section).
 */
export function HeroCarousel({
  slides,
  title,
  primary,
  secondary,
  top,
}: {
  slides: HeroSlide[];
  title: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  /** rendered above the headline (used for the trust strip) */
  top?: React.ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  // Only the first photo loads with the page; the rest are added once it has settled.
  const [restReady, setRestReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRestReady(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);

  useEffect(() => {
    if (paused || hovering || !restReady) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(t);
  }, [index, paused, hovering, restReady, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Welcome"
      className="-mt-[4.75rem] px-0 sm:-mt-[5.25rem]"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
    >
      <div
        className="relative isolate flex min-h-[580px] flex-col overflow-hidden rounded-[2rem] bg-brand-200 px-5 pb-6 pt-24 sm:min-h-[620px] sm:rounded-[2.5rem] sm:px-10 sm:pb-10 sm:pt-28 lg:min-h-[680px]"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
      >
        {/* background photos */}
        {slides.map((s, i) => (
          <div
            key={s.image}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${n}`}
            aria-hidden={i !== index}
            className={cn("absolute inset-0 -z-10 transition-opacity duration-1000", i === index ? "opacity-100" : "opacity-0")}
          >
            {(i === 0 || restReady || i === index) && (
            <Image
              src={s.image}
              alt={s.alt ?? ""}
              fill
              sizes="(min-width: 1280px) 1248px, 100vw"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="object-cover"
            />
            )}
          </div>
        ))}
        {/* soft gradients keep the white text readable on any photo */}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/25 via-transparent to-black/45" aria-hidden="true" />

        {top}

        <h1 className="text-center font-heading text-[13vw] font-bold uppercase leading-[0.9] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(91,26,46,0.35)] sm:text-[10vw] lg:text-[128px]">
          {title}
        </h1>

        <div className="mt-auto flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-xs text-sm font-medium leading-relaxed text-white drop-shadow sm:text-[15px]" aria-live={paused ? "polite" : "off"}>
            {slides[index].text}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={primary.href} className="btn-primary px-6 py-3">
              {primary.label}
            </Link>
            <Link href={secondary.href} className="btn bg-white px-6 py-3 text-brand-900 shadow-soft hover:bg-brand-50">
              {secondary.label}
            </Link>
          </div>
        </div>

        <div className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-white/25 px-1.5 py-1 backdrop-blur sm:flex">
          {slides.map((_, i) => (
            <button key={i} type="button" onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === index} className="flex size-7 items-center justify-center">
              <span className={cn("block h-2 rounded-full transition-all", i === index ? "w-6 bg-white" : "w-2 bg-white/60")} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            className="flex size-7 items-center justify-center rounded-full text-white hover:bg-white/20"
          >
            {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  );
}
