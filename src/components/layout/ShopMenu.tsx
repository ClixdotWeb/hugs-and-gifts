"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MenuItem } from "./menu-data";
import { cn, formatINR } from "@/lib/format";

/**
 * "Shop" mega menu inside the floating nav pill.
 * Hover or click "Shop" to open. Inside, hovering or focusing a category shows its
 * subcategories and one featured product. Escape closes and returns focus.
 */
export function ShopMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(items[0]?.slug);
  const btnRef = useRef<HTMLButtonElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const later = (fn: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const current = items.find((i) => i.slug === active) ?? items[0];
  const close = () => setOpen(false);

  return (
    <div
      ref={wrapRef}
      className="static"
      onMouseEnter={() => later(() => setOpen(true), 80)}
      onMouseLeave={() => later(() => setOpen(false), 180)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          btnRef.current?.focus();
        }
      }}
    >
      <button
        ref={btnRef}
        type="button"
        aria-expanded={open}
        aria-controls="shop-menu"
        onClick={() => setOpen((o) => !o)}
        className={cn("flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors", open ? "bg-brand-100 text-brand" : "text-ink hover:bg-brand-50")}
      >
        Shop <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      <div id="shop-menu" hidden={!open} className="absolute inset-x-0 top-full z-50 pt-3">
        <div className="animate-fade-in grid grid-cols-[260px_1fr_220px] gap-6 rounded-[2rem] bg-white p-6 shadow-lift ring-1 ring-line">
          <nav aria-label="Categories">
            <ul className="space-y-0.5">
              {items.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/category/${item.slug}`}
                    onClick={close}
                    onMouseEnter={() => setActive(item.slug)}
                    onFocus={() => setActive(item.slug)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                      active === item.slug ? "bg-brand-100 text-brand" : "text-ink hover:bg-brand-50",
                    )}
                  >
                    {item.name}
                    <ArrowRight className={cn("size-4 transition-opacity", active === item.slug ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {current && (
            <div className="border-l border-line pl-6">
              <p className="eyebrow mb-3">{current.name}</p>
              <ul className="grid grid-cols-2 gap-2">
                {current.subcategories.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/category/${current.slug}?sub=${s.slug}`}
                      onClick={close}
                      className="block rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-brand-100 hover:text-brand"
                    >
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/category/${current.slug}`} onClick={close} className="btn-primary mt-5 px-5 py-2.5">
                Shop all {current.name} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}
          {current?.featured && (
            <Link href={`/product/${current.featured.slug}`} onClick={close} className="group block">
              <p className="eyebrow mb-3">Featured</p>
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface">
                <Image src={current.featured.image} alt="" fill sizes="220px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
              </div>
              <p className="mt-3 text-sm font-semibold text-ink group-hover:text-brand">{current.featured.name}</p>
              <p className="text-sm font-bold text-brand-900">From {formatINR(current.featured.price)}</p>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
