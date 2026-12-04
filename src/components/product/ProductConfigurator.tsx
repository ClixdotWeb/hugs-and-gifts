"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Minus, Palette, Plus, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/data/types";
import type { EditorResult } from "@/components/editor/Editor";
import { PriceTag } from "@/components/ui/PriceTag";
import { addToCart, useCart } from "@/lib/cart";
import { loadDesign, type StoredDesign } from "@/lib/design-db";
import { cn, formatINR } from "@/lib/format";
import { bulkTiers, linePrice, unitPrice } from "@/lib/pricing";
import { openCart } from "@/lib/cart-drawer";

const Editor = dynamic(() => import("@/components/editor/Editor"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/90" role="status">
      <p className="font-semibold text-brand">Opening the editor…</p>
    </div>
  ),
});

export function ProductConfigurator({ product }: { product: Product }) {
  const sp = useSearchParams();
  const editId = sp.get("edit");
  const { items } = useCart();
  const editing = editId ? items.find((i) => i.id === editId && i.productSlug === product.slug) : undefined;

  const [sizeId, setSizeId] = useState(product.sizes[0].id);
  const [shapeId, setShapeId] = useState(product.shapes?.[0]?.id);
  const [qty, setQty] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [initialDesign, setInitialDesign] = useState<StoredDesign | undefined>();
  const [added, setAdded] = useState<string | null>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);

  // Show a sticky buy bar on phones once the main button scrolls out of view.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const check = () => setCtaVisible(el.getBoundingClientRect().bottom > 0);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  // When arriving from the cart with ?edit=<id>, adopt that line's options once it is available.
  const [adopted, setAdopted] = useState<string | null>(null);
  if (editing && adopted !== editing.id) {
    setAdopted(editing.id);
    setSizeId(editing.sizeId);
    if (editing.shapeId) setShapeId(editing.shapeId as typeof shapeId);
    setQty(editing.quantity);
  }
  useEffect(() => {
    if (!editing?.designId) return;
    let live = true;
    loadDesign(editing.designId).then((d) => live && setInitialDesign(d));
    return () => {
      live = false;
    };
  }, [editing?.designId]);

  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0];
  const shape = product.shapes?.find((s) => s.id === shapeId);
  const { price, mrp } = unitPrice(product, sizeId, shapeId);
  const lp = linePrice(price, qty);
  const unitLabel = product.unit === "Each Pack" ? `Each Pack${product.packSize ? ` of ${product.packSize}` : ""}` : "Each";

  const onSave = (r: EditorResult) => {
    const id = addToCart(
      {
        productSlug: product.slug,
        productName: product.name,
        image: product.images[0],
        sizeId: size.id,
        sizeLabel: size.label,
        shapeId: shape?.id,
        shapeLabel: shape?.label,
        unit: product.unit,
        unitPrice: price,
        unitMrp: mrp,
        quantity: qty,
        maxQuantity: product.maxQuantity,
        designId: r.designId,
        thumbnail: r.thumbnail,
        lowResWarning: r.lowRes,
      },
      editing?.id,
    );
    setEditorOpen(false);
    if (!editing) {
      setAdded(id);
      setInitialDesign(undefined);
    }
    openCart();
  };

  return (
    <div className="space-y-5">
      <div>
        <PriceTag price={price} mrp={mrp} unit={unitLabel} size="lg" />
        <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
      </div>

      {/* Size */}
      <fieldset>
        <legend className="mb-2 text-sm font-bold">
          {product.personalisation.mockup === "phone" ? "Phone model" : "Size"}: <span className="font-normal text-muted">{size.label}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <label
              key={s.id}
              className={cn(
                "cursor-pointer rounded-xl border px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                sizeId === s.id ? "border-brand bg-brand-50 font-semibold text-brand" : "border-line hover:border-brand-200",
              )}
            >
              <input type="radio" name="size" value={s.id} checked={sizeId === s.id} onChange={() => setSizeId(s.id)} className="sr-only" />
              {s.label}
              <span className="block text-xs font-normal text-muted">{formatINR(s.price + (shape?.priceDelta ?? 0))}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Shape */}
      {product.shapes && product.shapes.length > 1 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold">
            Shape: <span className="font-normal text-muted">{shape?.label}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.shapes.map((s) => (
              <label
                key={s.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                  shapeId === s.id ? "border-brand bg-brand-50 font-semibold text-brand" : "border-line hover:border-brand-200",
                )}
              >
                <input type="radio" name="shape" value={s.id} checked={shapeId === s.id} onChange={() => setShapeId(s.id)} className="sr-only" />
                <ShapeIcon shape={s.id} />
                {s.label}
                {s.priceDelta > 0 && <span className="text-xs font-normal text-muted">+{formatINR(s.priceDelta)}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {/* Quantity */}
      <div>
        <p className="mb-2 text-sm font-bold" id="qty-label">
          Quantity
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center rounded-full border border-line" role="group" aria-labelledby="qty-label">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5" aria-label="Decrease quantity" disabled={qty <= 1}>
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={product.maxQuantity}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Math.min(product.maxQuantity, Number(e.target.value) || 1)))}
              aria-label="Quantity"
              className="w-12 border-0 bg-transparent text-center font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button type="button" onClick={() => setQty((q) => Math.min(product.maxQuantity, q + 1))} className="p-2.5" aria-label="Increase quantity">
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div aria-live="polite" className="text-sm">
            <span className="font-bold">Total {formatINR(lp.total)}</span>
            {lp.pct > 0 && <span className="ml-2 text-success">You save {formatINR(lp.bulkSaving)} ({lp.pct}% bulk discount)</span>}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">
          Bulk savings: {bulkTiers
            .slice()
            .reverse()
            .map((t) => `${t.percentOff}% off ${t.min}+`)
            .join(" · ")}
        </p>
      </div>

      {editing && (
        <p className="rounded-xl bg-accent-50 p-3 text-sm">
          You&apos;re editing an item in your cart. Saving will update it.
        </p>
      )}

      <button ref={ctaRef} type="button" onClick={() => setEditorOpen(true)} className="btn-primary w-full py-4 text-base">
        <Palette className="size-5" aria-hidden="true" />
        {editing ? "Edit your design" : "Personalise & add to cart"}
      </button>

      {/* sticky mobile buy bar */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur transition-transform duration-200 lg:hidden",
          ctaVisible || editorOpen ? "translate-y-full" : "translate-y-0",
        )}
        aria-hidden={ctaVisible}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted">
            {size.label}
            {shape ? ` · ${shape.label}` : ""} · Qty {qty}
          </p>
          <p className="font-sans font-bold tabular-nums tracking-tight text-xl">{formatINR(lp.total)}</p>
        </div>
        <button type="button" tabIndex={ctaVisible ? -1 : 0} onClick={() => setEditorOpen(true)} className="btn-primary px-5 py-3">
          <Palette className="size-4" aria-hidden="true" /> {editing ? "Edit design" : "Personalise"}
        </button>
      </div>

      {added && (
        <div role="status" className="flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center">
          <p className="flex flex-1 items-center gap-2 text-sm font-semibold text-success">
            <CheckCircle2 className="size-5" aria-hidden="true" /> Added to your cart
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={openCart} className="btn-primary px-4 py-2">
              <ShoppingBag className="size-4" aria-hidden="true" /> View cart
            </button>
            <button type="button" onClick={() => setAdded(null)} className="btn-outline px-4 py-2">
              Make another
            </button>
          </div>
        </div>
      )}

      {editorOpen && (
        <Editor
          product={{
            slug: product.slug,
            name: product.name,
            slots: product.personalisation.photoSlots,
            allowText: product.personalisation.allowText,
            mockup: product.personalisation.mockup,
          }}
          sizeLabel={size.label}
          widthIn={size.widthIn}
          heightIn={size.heightIn}
          shape={shape?.id ?? "rectangle"}
          initial={initialDesign}
          onClose={() => setEditorOpen(false)}
          onSave={onSave}
        />
      )}
    </div>
  );
}

function ShapeIcon({ shape }: { shape: string }) {
  const common = "size-4 fill-current opacity-70";
  if (shape === "circle")
    return (
      <svg viewBox="0 0 16 16" className={common} aria-hidden="true">
        <circle cx="8" cy="8" r="7" />
      </svg>
    );
  if (shape === "heart")
    return (
      <svg viewBox="0 0 16 16" className={common} aria-hidden="true">
        <path d="M8 14.5 2 8.6A3.6 3.6 0 0 1 8 3.4a3.6 3.6 0 0 1 6 5.2Z" />
      </svg>
    );
  if (shape === "square")
    return (
      <svg viewBox="0 0 16 16" className={common} aria-hidden="true">
        <rect x="1.5" y="1.5" width="13" height="13" rx="1" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" className={common} aria-hidden="true">
      <rect x="3" y="1" width="10" height="14" rx="1" />
    </svg>
  );
}
