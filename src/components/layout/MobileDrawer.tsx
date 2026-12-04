"use client";

import Link from "next/link";
import { ChevronDown, CircleUserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MenuItem } from "./menu-data";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";

const accountLinks = [
  { href: "/account", label: "My Account" },
  { href: "/account/orders", label: "My Orders" },
  { href: "/track-order", label: "Track Order" },
  { href: "/product-finder", label: "Product Finder" },
  { href: "/faqs", label: "FAQs" },
  { href: "/contact", label: "Contact Us" },
];

export function MobileDrawer({ items, open, onClose }: { items: MenuItem[]; open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>("a, button");
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between bg-brand-100 px-4 py-4 text-ink">
          <div className="flex items-center gap-3">
            <CircleUserRound className="size-9 text-brand" aria-hidden="true" />
            <div>
              <p className="font-heading text-lg font-bold">Welcome {user ? user.name || "back" : "Guest"}</p>
              {user ? (
                <p className="text-xs text-muted">+91 {user.phone}</p>
              ) : (
                <p className="text-sm">
                  <Link href="/account/login" onClick={onClose} className="font-semibold text-brand underline">
                    Login
                  </Link>{" "}
                  /{" "}
                  <Link href="/account/login?mode=register" onClick={onClose} className="font-semibold text-brand underline">
                    Sign Up
                  </Link>
                </p>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-full p-2 hover:bg-white">
            <X className="size-6" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Categories" className="flex-1">
          <p className="px-4 pb-1 pt-4 text-xs font-bold uppercase tracking-wider text-muted">Shop by category</p>
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const isOpen = expanded === item.slug;
              return (
                <li key={item.slug}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`m-${item.slug}`}
                    onClick={() => setExpanded(isOpen ? null : item.slug)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left font-semibold"
                  >
                    {item.name}
                    <ChevronDown className={cn("size-5 text-muted transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                  </button>
                  <ul id={`m-${item.slug}`} hidden={!isOpen} className="bg-surface pb-2">
                    <li>
                      <Link href={`/category/${item.slug}`} onClick={onClose} className="block px-6 py-2.5 text-sm font-semibold text-brand">
                        Shop all {item.name}
                      </Link>
                    </li>
                    {item.subcategories.map((s) => (
                      <li key={s.slug}>
                        <Link href={`/category/${item.slug}?sub=${s.slug}`} onClick={onClose} className="block px-6 py-2.5 text-sm">
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav aria-label="Account" className="border-t-8 border-surface">
          <ul>
            {accountLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={onClose} className="block px-4 py-3 text-sm font-medium hover:bg-surface">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
