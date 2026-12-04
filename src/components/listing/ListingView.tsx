"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Category, Product } from "@/data/types";
import { ProductCard } from "@/components/ui/ProductCard";
import { SortMenu } from "./SortMenu";
import { cn } from "@/lib/format";
import { replaceQuery, useQueryString } from "@/lib/use-query";
import { PRICE_BANDS, SIZE_BANDS, SORTS, applyFilters, facetOptions, readFilters, type FilterState } from "./filters";

const PAGE_SIZE = 12;
const SHAPE_LABELS: Record<string, string> = { rectangle: "Rectangle", square: "Square", circle: "Round", heart: "Heart" };

export function ListingView({ category, products }: { category: Category; products: Product[] }) {
  const qs = useQueryString();
  const sp = useMemo(() => new URLSearchParams(qs), [qs]);
  const filters = useMemo(() => readFilters(sp), [sp]);
  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const facets = useMemo(() => facetOptions(products), [products]);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [drawer, setDrawer] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const filterKey = sp.toString();
  const [lastKey, setLastKey] = useState(filterKey);
  if (lastKey !== filterKey) {
    // reset paging whenever filters change (render-time state adjustment)
    setLastKey(filterKey);
    setVisible(PAGE_SIZE);
  }

  // Infinite scroll — the "Load more" button remains as a keyboard/no-JS-friendly fallback.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setVisible((v) => Math.min(v + PAGE_SIZE, results.length));
      },
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [results.length]);

  const update = (key: keyof FilterState, value: string, multi = true) => {
    const next = new URLSearchParams(sp.toString());
    if (multi) {
      const cur = new Set(filters[key] as string[]);
      if (cur.has(value)) cur.delete(value);
      else cur.add(value);
      if (cur.size) next.set(key, [...cur].join(","));
      else next.delete(key);
    } else {
      next.set(key, value);
    }
    replaceQuery(next);
  };
  const clearAll = () => replaceQuery(new URLSearchParams());

  const activeChips = [
    ...filters.sub.map((v) => ({ key: "sub" as const, v, label: category.subcategories.find((s) => s.slug === v)?.name ?? v })),
    ...filters.price.map((v) => ({ key: "price" as const, v, label: PRICE_BANDS.find((b) => b.id === v)?.label ?? v })),
    ...filters.type.map((v) => ({ key: "type" as const, v, label: v })),
    ...filters.size.map((v) => ({ key: "size" as const, v, label: SIZE_BANDS.find((b) => b.id === v)?.label ?? v })),
    ...filters.shape.map((v) => ({ key: "shape" as const, v, label: SHAPE_LABELS[v] ?? v })),
  ];

  const panel = (
    <div className="space-y-6">
      <FilterGroup title="Category">
        {category.subcategories.map((s) => (
          <Check key={s.slug} label={s.name} checked={filters.sub.includes(s.slug)} onChange={() => update("sub", s.slug)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Price">
        {PRICE_BANDS.map((b) => (
          <Check key={b.id} label={b.label} checked={filters.price.includes(b.id)} onChange={() => update("price", b.id)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Type">
        {facets.types.map(([t, n]) => (
          <Check key={t} label={t} count={n} checked={filters.type.includes(t)} onChange={() => update("type", t)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Size">
        {SIZE_BANDS.map((b) => (
          <Check key={b.id} label={b.label} checked={filters.size.includes(b.id)} onChange={() => update("size", b.id)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Shape">
        {facets.shapes.map(([s, n]) => (
          <Check key={s} label={SHAPE_LABELS[s] ?? s} count={n} checked={filters.shape.includes(s)} onChange={() => update("shape", s)} />
        ))}
      </FilterGroup>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-8">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-36">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-sans text-base font-bold">Filters</h2>
            {activeChips.length > 0 && (
              <button type="button" onClick={clearAll} className="text-sm font-semibold text-brand hover:underline">
                Clear all
              </button>
            )}
          </div>
          {panel}
        </div>
      </aside>

      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setDrawer(true)} className="btn-outline h-10 px-4 lg:hidden" aria-haspopup="dialog">
            <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters
            {activeChips.length > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{activeChips.length}</span>}
          </button>
          <p className="hidden text-sm text-muted lg:block" aria-live="polite">
            {results.length} {results.length === 1 ? "product" : "products"}
          </p>
          <SortMenu value={filters.sort} options={SORTS} onChange={(v) => update("sort", v, false)} />
        </div>

        {activeChips.length > 0 && (
          <ul className="mb-4 flex flex-wrap gap-2" aria-label="Active filters">
            {activeChips.map((c) => (
              <li key={`${c.key}-${c.v}`}>
                <button
                  type="button"
                  onClick={() => update(c.key, c.v)}
                  className="flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand"
                >
                  {c.label}
                  <X className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">— remove filter</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mb-3 text-sm text-muted lg:hidden" aria-live="polite">
          {results.length} {results.length === 1 ? "product" : "products"}
        </p>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center">
            <p className="font-semibold">No products match those filters.</p>
            <button type="button" onClick={clearAll} className="btn-primary mt-4">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Products</h2>
            <ul className="grid grid-cols-2 grid-gap sm:grid-cols-3 xl:grid-cols-4">
              {results.slice(0, visible).map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 2} />
                </li>
              ))}
            </ul>
            {visible < results.length && (
              <div ref={sentinel} className="mt-6 text-center">
                <button type="button" className="btn-outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                  Load more ({results.length - visible} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {drawer && (
        <FilterDrawer onClose={() => setDrawer(false)} onClear={clearAll} count={results.length}>
          {panel}
        </FilterDrawer>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{title}</legend>
      <div className="space-y-1">{children}</div>
    </fieldset>
  );
}

function Check({ label, checked, onChange, count }: { label: string; checked: boolean; onChange: () => void; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm hover:bg-surface">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 accent-brand" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-muted">{count}</span>}
    </label>
  );
}

function FilterDrawer({
  children,
  onClose,
  onClear,
  count,
}: {
  children: React.ReactNode;
  onClose: () => void;
  onClear: () => void;
  count: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-3xl bg-white">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-sans text-base font-bold">Filters</h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="rounded-full p-2 hover:bg-surface">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        <div className="flex gap-3 border-t border-line p-4">
          <button type="button" onClick={onClear} className={cn("btn-outline flex-1")}>
            Clear all
          </button>
          <button type="button" onClick={onClose} className="btn-primary flex-1">
            Show {count} results
          </button>
        </div>
      </div>
    </div>
  );
}
