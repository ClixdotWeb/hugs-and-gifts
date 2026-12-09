"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { useAuth } from "@/lib/auth";
import { useCartCount } from "@/lib/cart";
import { cn } from "@/lib/format";
import type { MenuItem } from "./menu-data";
import { MobileDrawer } from "./MobileDrawer";
import { SearchBox } from "./SearchBox";
import { ShopMenu } from "./ShopMenu";
import dynamic from "next/dynamic";
import { openCart, useCartDrawerOpen } from "@/lib/cart-drawer";

// The cart drawer animates with framer-motion (~150 KB). Keep it out of every page's first load:
// it is fetched when the shopper shows intent (hover/focus/touch on the cart) and rendered once opened.
const loadCartDrawer = () => import("@/components/cart/CartDrawer");
const CartDrawer = dynamic(() => loadCartDrawer().then((m) => m.CartDrawer), { ssr: false });

/** Utility links shown in the nav pill (desktop) and in the mobile drawer. */
const navLinks = [
  { href: "/product-finder", label: "Product Finder" },
  { href: "/track-order", label: "Track Order" },
  { href: "/faqs", label: "FAQs", xl: true },
  { href: "/contact", label: "Contact Us" },
];

export function Header({ menu }: { menu: MenuItem[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const count = useCartCount();
  const { user } = useAuth();
  const pathname = usePathname();
  const closeDrawer = useCallback(() => setDrawer(false), []);
  const cartOpen = useCartDrawerOpen();
  const [cartUsed, setCartUsed] = useState(false);
  if (cartOpen && !cartUsed) setCartUsed(true);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);

  // close the search when the page changes (e.g. after picking a result)
  const [searchPath, setSearchPath] = useState(pathname);
  if (searchPath !== pathname) {
    setSearchPath(pathname);
    setSearchOpen(false);
  }

  // close the search on a click/tap outside it, or on Escape
  useEffect(() => {
    if (!searchOpen) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (searchPanelRef.current?.contains(t) || searchBtnRef.current?.contains(t)) return;
      setSearchOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSearchOpen(false);
      searchBtnRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [searchOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const iconBtn = "flex size-10 items-center justify-center rounded-full transition-colors";

  return (
    <>
      <header className="sticky top-0 z-50 pt-3 sm:pt-4">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <div className="container-x relative">
          {/* Floating nav pill */}
          <div
            className={cn(
              "flex items-center gap-2 rounded-full bg-white/95 py-2 pl-3 pr-2 ring-1 ring-line backdrop-blur transition-shadow sm:pl-5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:pl-7",
              scrolled ? "shadow-[0_4px_16px_-8px_rgba(0,0,0,0.12)]" : "shadow-none",
            )}
          >
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" aria-haspopup="dialog" className={cn(iconBtn, "-ml-1 text-ink hover:bg-brand-50 lg:hidden")}>
              <Menu className="size-5" aria-hidden="true" />
            </button>

            <Link href="/" className="shrink-0 lg:justify-self-start" aria-label={`${brand.name} — home`}>
              <Image src={brand.logo} alt={brand.name} width={1112} height={461} preload className="h-9 w-auto sm:h-11" />
            </Link>

            <nav aria-label="Main" className="hidden items-center justify-center gap-1 lg:flex xl:gap-2">
              <ShopMenu items={menu} />
              {navLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={pathname.startsWith(l.href) ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3 py-2 text-sm font-semibold transition-colors xl:px-4",
                    pathname.startsWith(l.href) ? "bg-brand-100 text-brand" : "text-ink hover:bg-brand-50",
                    l.xl && "hidden xl:block",
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-1.5 lg:ml-0 lg:justify-self-end">
              <button
                ref={searchBtnRef}
                type="button"
                onClick={() => setSearchOpen((o) => !o)}
                aria-expanded={searchOpen}
                aria-controls="nav-search"
                aria-label={searchOpen ? "Close search" : "Search products"}
                className={cn(iconBtn, searchOpen ? "bg-brand-100 text-brand" : "text-ink hover:bg-brand-50")}
              >
                {searchOpen ? <X className="size-5" aria-hidden="true" /> : <Search className="size-5" aria-hidden="true" />}
              </button>
              <Link
                href={user ? "/account" : "/account/login"}
                aria-label={user ? `My account (${user.name || "signed in"})` : "Login or register"}
                className={cn(iconBtn, "bg-brand-50 text-brand hover:bg-brand-100")}
              >
                <UserRound className="size-5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={openCart}
                onPointerEnter={() => void loadCartDrawer()}
                onFocus={() => void loadCartDrawer()}
                onTouchStart={() => void loadCartDrawer()}
                aria-haspopup="dialog"
                aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
                className={cn(iconBtn, "relative bg-brand-500 text-white hover:bg-brand")}
              >
                <ShoppingBag className="size-5" aria-hidden="true" />
                {count > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-brand ring-1 ring-brand-200" aria-hidden="true">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Search drops down under the pill. Only the white box counts as "inside": the full-width
              strip around it lets clicks through, so a click anywhere beside the box closes it. */}
          <div id="nav-search" hidden={!searchOpen} className="pointer-events-none absolute inset-x-4 top-full z-40 pt-3 sm:inset-x-6 lg:inset-x-8">
            <div ref={searchPanelRef} className="pointer-events-auto mx-auto max-w-2xl animate-fade-in rounded-[1.75rem] bg-white p-3 shadow-lift ring-1 ring-line">
              {searchOpen && <SearchBox autoFocus />}
            </div>
          </div>
        </div>
      </header>

      <MobileDrawer items={menu} open={drawer} onClose={closeDrawer} />
      {cartUsed && <CartDrawer />}

    </>
  );
}
