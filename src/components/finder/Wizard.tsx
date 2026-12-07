"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Product } from "@/data/types";
import { ProductCard } from "@/components/ui/ProductCard";

export interface WizardStep {
  key: string;
  title: string;
  question: string;
  options: { value: string; label: string; hint?: string }[];
}

/**
 * Step-by-step chooser. Answers live in the URL (?occasion=…&budget=…) so results are shareable
 * and the browser back button steps back through the questions.
 */
export function Wizard({
  steps,
  products,
  match,
  resultsTitle,
}: {
  steps: WizardStep[];
  products: Product[];
  match: (p: Product, answers: Record<string, string>) => number;
  resultsTitle: string;
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const answers = Object.fromEntries(steps.map((s) => [s.key, sp.get(s.key) ?? ""]));
  const current = steps.findIndex((s) => !answers[s.key]);
  const done = current === -1;
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [current]);

  const choose = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    next.set(key, value);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const back = () => {
    const idx = done ? steps.length - 1 : current - 1;
    if (idx < 0) return;
    const next = new URLSearchParams(sp.toString());
    steps.slice(idx).forEach((s) => next.delete(s.key));
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const results = done
    ? products
        .map((p) => ({ p, score: match(p, answers) }))
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score || b.p.rating - a.p.rating)
        .map((r) => r.p)
    : [];

  return (
    <div>
      {!done ? (
        <section aria-labelledby="wizard-q">
          <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
            <h2 id="wizard-q" ref={headingRef} tabIndex={-1} className="font-heading text-[22px] font-bold leading-tight outline-none sm:text-[28px] lg:text-[32px]">
              <span className="sr-only">Question {current + 1} of {steps.length}: </span>
              {steps[current].question}
            </h2>
            {current > 0 && (
              <button type="button" onClick={back} className="inline-flex shrink-0 items-center gap-1.5 pb-1 text-sm font-semibold text-muted transition-colors hover:text-brand">
                <ArrowLeft className="size-4" aria-hidden="true" /> Back
              </button>
            )}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {steps[current].options.map((o) => (
              <li key={o.value}>
                <button
                  type="button"
                  onClick={() => choose(steps[current].key, o.value)}
                  className="group flex h-full w-full items-center gap-4 rounded-2xl bg-white px-5 py-4 text-left ring-1 ring-line transition-all duration-200 hover:bg-brand-50/60 hover:ring-brand-300 focus-visible:ring-brand-500"
                >
                  {/* selection circle: fills on hover */}
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full ring-1 ring-brand-300 transition-colors group-hover:bg-brand-500 group-hover:ring-brand-500" aria-hidden="true">
                    <span className="size-1.5 rounded-full bg-white opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug text-brand-900">{o.label}</span>
                    {o.hint && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{o.hint}</span>}
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 -translate-x-1 text-brand-500 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section aria-labelledby="wizard-results">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="wizard-results" ref={headingRef} tabIndex={-1} className="font-heading text-[22px] font-bold leading-tight outline-none sm:text-[28px] lg:text-[32px]">
                {resultsTitle} <span className="tabular-nums text-muted">({results.length})</span>
              </h2>
              <p className="mt-1 text-sm text-muted">
                {steps.map((s) => s.options.find((o) => o.value === answers[s.key])?.label).join(" · ")}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={back} className="btn-outline px-4 py-2">
                <ArrowLeft className="size-4" aria-hidden="true" /> Change answers
              </button>
              <Link href={pathname} className="btn-ghost px-4 py-2">
                <RotateCcw className="size-4" aria-hidden="true" /> Start over
              </Link>
            </div>
          </div>
          {results.length ? (
            <ul className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-4">
              {results.slice(0, 24).map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl bg-surface p-6 text-center">
              Nothing fits all three answers. Try a higher budget, or{" "}
              <Link href="/category/gifting" className="font-semibold text-brand underline">
                browse all gifts
              </Link>
              .
            </p>
          )}
        </section>
      )}
    </div>
  );
}
