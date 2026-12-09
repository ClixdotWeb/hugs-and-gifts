"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { Product } from "@/data/types";
import { ProductCard } from "@/components/ui/ProductCard";
import { cn } from "@/lib/format";

export interface RangeTab {
  slug: string;
  name: string;
  blurb: string;
  products: Product[];
}

/**
 * "Explore our range": one compact section instead of a panel per category. A row of category
 * tabs (scrolls sideways on phones), one row of products for the chosen tab, and a link to the
 * full category. Arrow keys move between tabs.
 */
export function RangeTabs({ tabs }: { tabs: RangeTab[] }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tab = tabs[active];

  const onKey = (e: React.KeyboardEvent) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (active + dir + tabs.length) % tabs.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section aria-labelledby={`${base}-heading`} className="container-x section-y">
      <div className="section-head">
        <p className="eyebrow mb-1.5 sm:mb-2">Something for everyone</p>
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          <h2 id={`${base}-heading`} className="section-title min-w-0">
            Explore our range
          </h2>
          <Link href={`/category/${tab.slug}`} className="btn-primary h-9 shrink-0 gap-1.5 px-3.5 text-xs sm:h-11 sm:gap-2 sm:px-5 sm:text-sm">
            View all <span className="sr-only">{tab.name}</span>
            <ArrowRight className="size-3.5 sm:size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* category tabs */}
      <div role="tablist" aria-label="Categories" onKeyDown={onKey} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-3 sm:overflow-visible sm:px-0 lg:grid lg:grid-cols-5">
        {tabs.map((t, i) => {
          const on = i === active;
          return (
            <button
              key={t.slug}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${base}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              className={cn(
                // a real border (not a ring) so the outline can never be clipped; equal widths on the desktop grid
                "flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors sm:px-5 lg:w-full",
                on ? "border-brand-900 bg-brand-900 text-white" : "border-brand-200 bg-brand-50 text-brand-900 hover:border-brand-300 hover:bg-brand-100",
              )}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-tab-${active}`} className="mt-5 sm:mt-8">
        <p className="mb-4 text-sm text-muted sm:mb-6 sm:text-[15px]">{tab.blurb}</p>
        {/* phones: a swipeable row; tablets: 3 across; desktop: 6 in a row */}
        <div key={tab.slug} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 animate-[fade-in_.3s_ease-out] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {tab.products.map((p) => (
            <ProductCard key={p.id} product={p} className="w-[44%] shrink-0 snap-start sm:w-auto" />
          ))}
        </div>
      </div>
    </section>
  );
}
