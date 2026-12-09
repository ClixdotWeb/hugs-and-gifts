"use client";

import { Check, Search, Smartphone } from "lucide-react";
import { useMemo, useState } from "react";
import { ALL_PHONE_MODELS, PHONE_BRANDS } from "@/data/phone-models";
import type { Product } from "@/data/types";
import { ProductCard } from "@/components/ui/ProductCard";
import { cn } from "@/lib/format";

/**
 * Mobile cases: search your phone, or pick a brand and then a model; then choose the case type.
 * Then every product in the range is shown; cases open with the phone already selected (?model=).
 */
export function PhoneFinder({ products }: { products: Product[] }) {
  const [brand, setBrand] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t.length < 2 ? [] : ALL_PHONE_MODELS.filter((m) => `${m.brandName} ${m.name}`.toLowerCase().includes(t)).slice(0, 12);
  }, [q]);
  const chosen = ALL_PHONE_MODELS.find((m) => m.id === model);
  const brandData = PHONE_BRANDS.find((b) => b.id === brand);
  const pickModel = (id: string, b: string) => {
    setBrand(b);
    setModel(id);
    setQ("");
    requestAnimationFrame(() => document.getElementById("case-types")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  return (
    <section id="find-your-phone" aria-labelledby="finder-heading" className="scroll-mt-24 rounded-[2rem] bg-brand-50 p-5 ring-1 ring-brand-200 sm:p-8 lg:p-10">
      <h2 id="finder-heading" className="text-center font-heading text-xl font-bold text-brand-900 sm:text-2xl lg:text-[28px]">
        Find your phone
      </h2>

      {/* search */}
      <div className="relative mx-auto mt-5 max-w-2xl">
        <label htmlFor="phone-search" className="sr-only">
          Search your phone model
        </label>
        <div className="flex items-center rounded-full bg-white p-1.5 ring-1 ring-brand-200 focus-within:ring-2 focus-within:ring-brand-300">
          <Search className="ml-3 size-5 text-muted" aria-hidden="true" />
          <input
            id="phone-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search your phone, e.g. iPhone 16 or Galaxy S25"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[15px] focus:outline-none"
          />
        </div>
        {q.trim().length >= 2 && (
          <ul className="absolute inset-x-0 top-full z-10 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-white p-2 shadow-lift ring-1 ring-line" role="listbox" aria-label="Matching phones">
            {hits.length ? (
              hits.map((m) => (
                <li key={m.id}>
                  <button type="button" role="option" aria-selected={false} onClick={() => pickModel(m.id, m.brand)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-brand-50">
                    <Smartphone className="size-4 text-brand" aria-hidden="true" />
                    {m.name}
                    <span className="ml-auto text-xs text-muted">{m.brandName}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-3 py-2.5 text-sm text-muted">No match. Try the brand list below, or message us on WhatsApp to request your phone.</li>
            )}
          </ul>
        )}
      </div>

      {/* brands */}
      <p className="mt-8 text-center text-sm font-semibold uppercase tracking-[0.14em] text-muted">Or select your brand</p>
      <div role="radiogroup" aria-label="Brand" className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
        {PHONE_BRANDS.map((b) => {
          const on = brand === b.id;
          return (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                setBrand(b.id);
                setModel(null);
              }}
              className={cn(
                "flex h-20 flex-col items-center justify-center gap-1.5 rounded-2xl bg-white text-sm font-semibold shadow-soft ring-1 transition-all",
                on ? "text-brand ring-2 ring-brand" : "text-ink ring-line hover:ring-brand-300",
              )}
            >
              <span className={cn("flex size-8 items-center justify-center rounded-full text-sm font-bold", on ? "bg-brand text-white" : "bg-brand-50 text-brand-900")} aria-hidden="true">
                {b.name.charAt(0)}
              </span>
              {b.name}
            </button>
          );
        })}
      </div>

      {/* models */}
      {brandData && (
        <div className="mt-8">
          <p className="mb-3 text-base font-bold text-brand-900">{brandData.name} models</p>
          <div role="radiogroup" aria-label={`${brandData.name} models`} className="flex flex-wrap gap-2.5">
            {brandData.models.map((m) => {
              const on = model === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => pickModel(m.id, brandData.id)}
                  className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors", on ? "border-brand bg-white font-semibold text-brand" : "border-line bg-white hover:border-brand-300")}
                >
                  {on && <Check className="size-4" aria-hidden="true" />}
                  {m.name}
                  {m.isNew && <span className="rounded-full bg-brand-900 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* everything in the range, for the chosen phone */}
      {chosen && (
        <div id="case-types" className="mt-8 scroll-mt-24">
          <p className="mb-4 text-base font-bold text-brand-900">
            Cases & accessories for your {chosen.name}
          </p>
          <div className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} href={p.personalisation.mockup === "phone" ? `/product/${p.slug}?model=${chosen.id}` : undefined} className="rounded-2xl bg-white p-2 shadow-soft ring-1 ring-line" />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
