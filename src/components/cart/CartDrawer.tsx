"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Pencil, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { brand } from "@/config/brand";
import { creditBalance, useAuth } from "@/lib/auth";
import { cartSums, removeFromCart, updateQuantity, useCart } from "@/lib/cart";
import { closeCart, useCartDrawerOpen } from "@/lib/cart-drawer";
import { deleteDesign } from "@/lib/design-db";
import { formatINR } from "@/lib/format";
import { computeTotals, linePrice } from "@/lib/pricing";
import { useStoreConfig } from "@/lib/store-config-client";
import { PriceBreakdown } from "./PriceBreakdown";

/**
 * Slide-in cart panel (right side). Opened from the header bag, the mobile bottom bar and after
 * adding to cart. Coupons and credits live on the full /cart page, linked at the bottom.
 * Esc, the backdrop or the close button shut it; focus is trapped while open and returned after.
 */
export function CartDrawer() {
  const open = useCartDrawerOpen();
  const cart = useCart();
  const { user, credits } = useAuth();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  const { pricing } = useStoreConfig();
  const balance = user ? creditBalance(credits) : 0;
  const sums = cartSums(cart.items);
  const totals = computeTotals({
    subtotal: sums.subtotal,
    mrpTotal: sums.mrpTotal,
    couponCode: cart.couponCode || undefined,
    creditsToUse: cart.useCredits ? balance : 0,
    creditsAvailable: balance,
    delivery: "standard",
    config: pricing,
  });

  // close when navigating to another page
  useEffect(() => {
    closeCart();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panelRef.current?.querySelector<HTMLElement>("button, a")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
      if (e.key === "Tab" && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        if (!f.length) return;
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
      clearTimeout(t);
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open]);

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div
            className="absolute inset-0 bg-brand-900/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={closeCart}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-white shadow-[-24px_0_60px_-30px_rgba(18,32,52,0.35)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 id="cart-drawer-title" className="font-heading text-2xl font-semibold">
                Your cart {sums.count > 0 && <span className="font-sans text-base font-semibold text-muted">({sums.count})</span>}
              </h2>
              <button type="button" onClick={closeCart} className="rounded-full p-2 text-ink hover:bg-brand-50" aria-label="Close cart">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            {cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <ShoppingBag className="size-12 text-muted" aria-hidden="true" />
                <p className="mt-3 text-lg font-bold">Your cart is empty</p>
                <p className="mt-1 text-sm text-muted">Pick something to personalise. It only takes a couple of minutes.</p>
                <Link href="/category/popular-products" className="btn-primary mt-5 px-6 py-3">
                  Browse popular products
                </Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5" aria-label="Items in your cart">
                  {cart.items.map((item) => {
                    const lp = linePrice(item.unitPrice, item.quantity);
                    return (
                      <li key={item.id} className="flex gap-3 py-4">
                        <Link href={`/product/${item.productSlug}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                          {item.thumbnail ? (
                            // design thumbnails are data URLs generated in the browser
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.thumbnail} alt={`Your design for ${item.productName}`} className="h-full w-full object-cover" />
                          ) : (
                            <Image src={item.image} alt={item.productName} fill sizes="80px" className="object-cover" />
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between gap-2">
                            <Link href={`/product/${item.productSlug}`} className="text-sm font-semibold leading-snug hover:text-brand">
                              {item.productName}
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                removeFromCart(item.id);
                                if (item.designId) deleteDesign(item.designId).catch(() => {});
                              }}
                              className="-mr-1 -mt-1 h-fit rounded-full p-1.5 text-muted hover:bg-surface hover:text-sale"
                              aria-label={`Remove ${item.productName}`}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                          <p className="text-xs text-muted">
                            {item.sizeLabel}
                            {item.shapeLabel && ` · ${item.shapeLabel}`}
                  {item.finishLabel && ` · ${item.finishLabel}`}
                  {item.optionsLabel && ` · ${item.optionsLabel}`}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex items-center rounded-full border border-line" role="group" aria-label={`Quantity for ${item.productName}`}>
                              <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} className="p-1.5 disabled:opacity-40" aria-label="Decrease quantity">
                                <Minus className="size-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-7 text-center text-sm font-semibold" aria-live="polite">
                                {item.quantity}
                              </span>
                              <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= item.maxQuantity} className="p-1.5 disabled:opacity-40" aria-label="Increase quantity">
                                <Plus className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <p className="text-sm font-bold">{formatINR(lp.total)}</p>
                          </div>
                          <Link href={`/product/${item.productSlug}?edit=${item.id}`} className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                            <Pencil className="size-3" aria-hidden="true" /> Edit design
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="border-t border-line bg-brand-50/50 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <PriceBreakdown t={totals} shippingNote={totals.shipping > 0 ? `Free over ${formatINR(brand.freeShippingThreshold)}` : undefined} />
                  <Link href="/checkout" className="btn-primary mt-4 w-full py-3 text-base">
                    Checkout · {formatINR(totals.total)}
                  </Link>
                  <Link href="/cart" className="mt-2 block text-center text-sm font-semibold text-brand hover:underline">
                    Apply a coupon or credits
                  </Link>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
