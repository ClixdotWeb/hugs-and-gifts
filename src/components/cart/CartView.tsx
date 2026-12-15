"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Coins, Minus, Pencil, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { brand } from "@/config/brand";
import { creditBalance, useAuth } from "@/lib/auth";
import { cartSums, removeFromCart, setCoupon, setUseCredits, updateQuantity, useCart } from "@/lib/cart";
import { deleteDesign } from "@/lib/design-db";
import { formatINR } from "@/lib/format";
import { useHydrated } from "@/lib/persisted-store";
import { computeTotals, linePrice } from "@/lib/pricing";
import { useStoreConfig } from "@/lib/store-config-client";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { PriceBreakdown } from "./PriceBreakdown";

export function CartView() {
  const hydrated = useHydrated();
  const cart = useCart();
  const { user, credits } = useAuth();
  const [code, setCode] = useState("");
  const { pricing, offers } = useStoreConfig();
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

  if (!hydrated) return <div className="h-64 animate-pulse rounded-2xl bg-surface" aria-busy="true" aria-label="Loading cart" />;

  if (cart.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
        <ShoppingBag className="mx-auto size-12 text-muted" aria-hidden="true" />
        <p className="mt-3 text-lg font-bold">Your cart is empty</p>
        <p className="mt-1 text-sm text-muted">Pick something to personalise. It only takes a couple of minutes.</p>
        <Link href="/category/popular-products" className="btn-primary mt-5">
          Browse popular products
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <ul className="space-y-4" aria-label="Items in your cart">
        {cart.items.map((item) => {
          const lp = linePrice(item.unitPrice, item.quantity);
          return (
            <li key={item.id} className="card flex gap-3 p-3 sm:gap-4 sm:p-4">
              <Link href={`/product/${item.productSlug}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-surface sm:size-28">
                {item.thumbnail ? (
                  // design thumbnails are data URLs generated in the browser
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.thumbnail} alt={`Your design for ${item.productName}`} className="h-full w-full object-cover" />
                ) : (
                  <Image src={item.image} alt={item.productName} fill sizes="112px" className="object-cover" />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <Link href={`/product/${item.productSlug}`} className="font-semibold leading-snug hover:text-brand">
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
                  {item.optionsLabel && ` · ${item.optionsLabel}`} · {formatINR(item.unitPrice)} / {item.unit}
                </p>
                {item.lowResWarning && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                    <AlertTriangle className="size-3.5" aria-hidden="true" /> A photo may print blurry at this size
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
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
                    <Link href={`/product/${item.productSlug}?edit=${item.id}`} className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50">
                      <Pencil className="size-3.5" aria-hidden="true" /> Edit design
                    </Link>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatINR(lp.total)}</p>
                    {lp.pct > 0 && <p className="text-xs text-success">{lp.pct}% bulk discount applied</p>}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="space-y-4 lg:sticky lg:top-36" aria-label="Order summary">
        {/* Coupon */}
        <div className="card p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-bold">
            <Tag className="size-4" aria-hidden="true" /> Coupon code
          </p>
          {cart.couponCode && !totals.couponError ? (
            <div className="flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm">
              <span>
                <strong className="text-success">{cart.couponCode}</strong> applied
              </span>
              <button type="button" onClick={() => setCoupon("")} className="font-semibold text-brand hover:underline">
                Remove
              </button>
            </div>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setCoupon(code);
              }}
            >
              <label className="flex-1">
                <span className="sr-only">Coupon code</span>
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" className="input uppercase" />
              </label>
              <button type="submit" className="btn-outline px-4" disabled={!code.trim()}>
                Apply
              </button>
            </form>
          )}
          {totals.couponError && (
            <p role="alert" className="mt-2 text-sm text-sale">
              {totals.couponError}
            </p>
          )}
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer font-semibold text-brand">View available offers</summary>
            <ul className="mt-2 space-y-1.5">
              {offers.map((c) => (
                <li key={c.code} className="flex items-center justify-between gap-2">
                  <span>
                    <strong>{c.code}</strong> — {c.label}
                  </span>
                  <button
                    type="button"
                    className="font-semibold text-brand hover:underline"
                    onClick={() => {
                      setCode(c.code);
                      setCoupon(c.code);
                    }}
                  >
                    Apply
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </div>

        {/* Credits */}
        <div className="card p-4">
          <p className="mb-1 flex items-center gap-2 text-sm font-bold">
            <Coins className="size-4" aria-hidden="true" /> Your credits
          </p>
          {user ? (
            <label className="flex items-center justify-between gap-2 text-sm">
              <span>
                Use {formatINR(balance)} available credits
                {balance === 0 && <span className="block text-xs text-muted">Earn 5% back as credits on every order.</span>}
              </span>
              <input type="checkbox" className="size-5 accent-brand" checked={cart.useCredits} disabled={balance === 0} onChange={(e) => setUseCredits(e.target.checked)} />
            </label>
          ) : (
            <p className="text-sm text-muted">
              <Link href="/account/login?next=/cart" className="font-semibold text-brand hover:underline">
                Log in
              </Link>{" "}
              to use your credits and earn 5% back.
            </p>
          )}
        </div>

        {/* Summary */}
        <div className="card p-4">
          <h2 className="mb-3 font-bold">Price details</h2>
          <PriceBreakdown
            t={totals}
            shippingNote={totals.shipping > 0 ? `Free over ${formatINR(brand.freeShippingThreshold)}` : undefined}
          />
          <Link href="/checkout" className="btn-primary mt-4 w-full py-3 text-base">
            Proceed to checkout
          </Link>
        </div>
        <TrustBadges compact className="px-2" />
      </aside>

      {/* sticky mobile checkout bar */}
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur lg:hidden">
        <div className="flex-1">
          <p className="text-xs text-muted">{sums.count} {sums.count === 1 ? "item" : "items"} · total</p>
          <p className="font-sans font-bold tabular-nums tracking-tight text-xl">{formatINR(totals.total)}</p>
        </div>
        <Link href="/checkout" className="btn-primary px-6 py-3">
          Checkout
        </Link>
      </div>
    </div>
  );
}
