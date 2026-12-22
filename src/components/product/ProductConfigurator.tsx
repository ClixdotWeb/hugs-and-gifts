"use client";

import { designsFor } from "@/data/design-kinds";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Minus, Palette, Plus, ShoppingBag, ShoppingCart, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Product } from "@/data/types";
import type { EditorPreset, EditorResult } from "@/components/editor/Editor";
import { PriceTag } from "@/components/ui/PriceTag";
import { setProductView } from "@/lib/product-view";
import { detailsFor } from "@/data/product-details";
import { addToCart, useCart } from "@/lib/cart";
import { loadDesign, type StoredDesign } from "@/lib/design-db";
import { cn, formatINR } from "@/lib/format";
import { getFinish, type Finish } from "@/data/finishes";
import { PhonePicker } from "./PhonePicker";
import { defaultOptions, optionsSummary, profileFor } from "@/data/product-profiles";
import { bulkTiers, linePrice, unitPrice } from "@/lib/pricing";
import { openCart } from "@/lib/cart-drawer";

/** the 3D viewer, loaded only where it's shown (the monogram nameplate's live preview) */
const Viewer3D = dynamic(() => import("@/components/editor/Viewer3D"), {
  ssr: false,
  loading: () => <div className="flex size-full items-center justify-center bg-surface text-[13px] text-muted">Building the 3D view...</div>,
});
/** a 1×1 white image: models that are only lettering need no photo */
const BLANK_ART = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";

// The editor is a separate chunk; it starts loading as soon as the shopper points at, focuses or touches
// a Personalise button, so it is usually ready by the time they click.
const loadEditor = () => import("@/components/editor/Editor");
const Editor = dynamic(loadEditor, {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-white/90" role="status">
      <p className="font-semibold text-brand">Opening the editor…</p>
    </div>
  ),
});

// the three-panel mug has its own designer (photo, collage, calendar or message on each panel)
const loadPanelEditor = () => import("@/components/editor/PanelMugEditor");
const PanelMugEditor = dynamic(loadPanelEditor, { ssr: false });

const preloadEditor = {
  onPointerEnter: () => void loadEditor(),
  onFocus: () => void loadEditor(),
  onTouchStart: () => void loadEditor(),
};

export function ProductConfigurator({ product }: { product: Product }) {
  const sp = useSearchParams();
  const editId = sp.get("edit");
  const { items } = useCart();
  const editing = editId ? items.find((i) => i.id === editId && i.productSlug === product.slug) : undefined;

  // phone cases: /product/<case>?model=<id> arrives with the phone already chosen
  const modelParam = sp.get("model");
  const [sizeId, setSizeId] = useState(product.sizes.find((s) => s.id === modelParam)?.id ?? product.sizes[0].id);
  // ?shape=<id> (e.g. from the "Pick your shape" tiles) chooses the shape, also when it changes on the same page
  const shapeParam = product.shapes?.find((s) => s.id === sp.get("shape"))?.id;
  const [shapeId, setShapeId] = useState(shapeParam ?? product.shapes?.[0]?.id);
  const [seenShapeParam, setSeenShapeParam] = useState(shapeParam);
  if (shapeParam !== seenShapeParam) {
    setSeenShapeParam(shapeParam);
    if (shapeParam) setShapeId(shapeParam);
  }
  const [qty, setQty] = useState(1);
  // arriving from "Try it before you upload" (?design=1&n=…&layout=…) opens the editor with those choices
  const preset = sp.get("design") === "1" ? parsePreset(sp) : undefined;
  const [editorOpen, setEditorOpen] = useState(!!preset);
  const [initialDesign, setInitialDesign] = useState<StoredDesign | undefined>();
  const [added, setAdded] = useState<string | null>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  // name-only products (pencils, pens): a name and a colour on this page, no photo editor
  const profile = profileFor(product);
  const nameOnly = profile.id === "name";
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);
  // name pencils: several names in one go, each with its own number of packs
  // name pencils and name pens: several names in one go, each with its own quantity
  const nameKind: "pencil" | "pen" = product.slug.includes("pencil") ? "pencil" : "pen";
  const multiName = nameOnly && (nameKind === "pencil" || product.type === "Name Pen");
  const unitWord = nameKind === "pencil" ? "pack" : /set/i.test(product.sizes.find((x) => x.id === sizeId)?.label ?? "") ? "set" : "pen";
  const [names, setNames] = useState([{ id: 1, text: "", packs: 1 }]);
  const [missing, setMissing] = useState<number[]>([]);
  const [opts, setOpts] = useState<Record<string, string>>(() => defaultOptions(profile));
  const optSum = optionsSummary(profile, opts);
  useEffect(() => {
    setProductView(product.slug, { opts, sizeId, shape: shapeId });
  }, [product.slug, opts, sizeId, shapeId]);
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
    if (nameOnly) {
      // older cart lines only kept the label ("Name: Arjun · …"), so fall back to reading it
      const text = editing.personalText ?? editing.optionsLabel?.match(/^Name: ([^·]+)/)?.[1]?.trim() ?? "";
      setName(text);
      setNames([{ id: 1, text, packs: editing.quantity }]);
      if (editing.options) setOpts((o) => ({ ...o, ...editing.options }));
    }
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
  const base = unitPrice(product, sizeId, shapeId);
  const price = base.price + (nameOnly ? optSum.delta : 0);
  const mrp = base.mrp;
  const totalPacks = names.reduce((n, x) => n + x.packs, 0);
  const lp = linePrice(price, multiName ? totalPacks : qty);
  const unitLabel = product.unit === "Each Pack" ? `Each Pack${product.packSize ? ` of ${product.packSize}` : ""}` : "Each";

  // price for one of the product's own sizes; wall-print finishes price themselves in the editor
  const quoteFor = (sid: string, _fid: Finish["id"] | undefined, q: number) => {
    const base = unitPrice(product, sid, shapeId);
    const l = linePrice(base.price, q);
    return { unit: base.price, mrp: base.mrp, total: l.total, pct: l.pct };
  };

  const onSave = (r: EditorResult) => {
    // the shopper may have changed size, finish or quantity in the editor
    const own = product.sizes.find((s) => s.id === r.sizeId);
    const finish = getFinish(r.finishId);
    if (own) setSizeId(own.id);
    setQty(r.quantity);
    // the colours picked in the editor, and the finished design for the 3D view beside the options
    if (r.options) setOpts(r.options);
    setProductView(product.slug, { art: r.art, photos: r.photoCount, shape: r.shape, opts: r.options });
    const id = addToCart(
      {
        productSlug: product.slug,
        productName: product.name,
        image: product.images[0],
        sizeId: r.sizeId,
        sizeLabel: r.sizeLabel,
        shapeId: shape?.id,
        shapeLabel: shape?.label,
        finishId: finish?.id,
        finishLabel: finish ? `${finish.label} finish` : undefined,
        optionsLabel: r.optionsLabel,
        unit: product.unit,
        unitPrice: r.unitPrice,
        unitMrp: r.unitMrp,
        quantity: r.quantity,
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

  const addNamed = () => {
    if (multiName) {
      const empty = names.filter((x) => !x.text.trim()).map((x) => x.id);
      setMissing(empty);
      if (empty.length) {
        document.getElementById(`pencil-name-${empty[0]}`)?.focus();
        return;
      }
      // one cart line per name; the bulk discount follows the total number of packs
      const unit = Math.round(lp.total / totalPacks);
      let last = "";
      // editing a cart line: the first name replaces it, any added names become new lines
      for (const [i, x] of names.entries()) {
        last = addToCart({
          productSlug: product.slug,
          productName: product.name,
          image: product.images[0],
          sizeId: size.id,
          sizeLabel: size.label,
          optionsLabel: [`Name: ${x.text.trim()}`, optSum.label].filter(Boolean).join(" · "),
          personalText: x.text.trim(),
          options: opts,
          unit: product.unit,
          unitPrice: unit,
          unitMrp: mrp,
          quantity: x.packs,
          maxQuantity: product.maxQuantity,
        }, i === 0 ? editing?.id : undefined);
      }
      setAdded(last);
      openCart();
      return;
    }
    const n = name.trim();
    if (!n) {
      setNameError(true);
      document.getElementById("name-to-print")?.focus();
      return;
    }
    const id = addToCart({
      productSlug: product.slug,
      productName: product.name,
      image: product.images[0],
      sizeId: size.id,
      sizeLabel: size.label,
      optionsLabel: [`Name: ${n}`, optSum.label].filter(Boolean).join(" · "),
      personalText: n,
      options: opts,
      unit: product.unit,
      unitPrice: price,
      unitMrp: mrp,
      quantity: qty,
      maxQuantity: product.maxQuantity,
    }, editing?.id);
    setAdded(id);
    openCart();
  };
  const primaryAction = nameOnly ? addNamed : () => setEditorOpen(true);
  const colourGroup = profile.options.find((g) => g.id === "colour");
  const colour = colourGroup?.choices.find((c) => c.id === opts.colour);

  return (
    <div className="space-y-5">
      <div>
        <PriceTag price={price} mrp={mrp} unit={unitLabel} size="lg" />
        <p className="mt-1 text-xs text-muted">Inclusive of all taxes</p>
      </div>

      {/* buy more, save more: the bulk tiers as a price each */}
      <div className="rounded-2xl bg-brand-50 px-4 py-3.5 ring-1 ring-brand-200">
        <p className="text-sm font-bold uppercase tracking-[0.08em] text-brand-900">Buy more, save more</p>
        <ul className="mt-1.5 space-y-1 text-sm">
          {bulkTiers
            .slice()
            .reverse()
            .map((t) => (
              <li key={t.min} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                Buy any <b>{t.min} or more</b> @ <b className="tabular-nums">{formatINR(Math.round(price * (1 - t.percentOff / 100)))}</b> each
              </li>
            ))}
        </ul>
      </div>

      {/* Phone: brand, then model */}
      {product.personalisation.mockup === "phone" && <PhonePicker sizeId={sizeId} sizes={product.sizes} onChange={setSizeId} />}

      {/* Size */}
      {product.personalisation.mockup !== "phone" && (
      <fieldset>
        <legend className="mb-2 text-sm font-bold">
          Size: <span className="font-normal text-muted">{size.label}</span>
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
      )}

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

      {/* name-only products choose their options here; everything else chooses them while personalising */}
      {nameOnly && profile.options.length > 0 && (
        <div className="space-y-5">
      {profile.options.map((g) => {
        const chosen = g.choices.find((c) => c.id === (opts[g.id] ?? g.defaultId));
        return (
          <fieldset key={g.id}>
            <legend className="mb-2 text-sm font-bold">
              {g.label}: <span className="font-normal text-muted">{chosen?.label}</span>
            </legend>
            <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={g.label}>
              {g.choices.map((c) => {
                const on = chosen?.id === c.id;
                const pick = () => setOpts((o) => ({ ...o, [g.id]: c.id }));
                return g.kind === "swatch" ? (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={c.label}
                    title={c.label}
                    onClick={pick}
                    className={cn("size-10 rounded-full border border-black/10", on ? "shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-brand)]" : "hover:shadow-[0_0_0_2px_#fff,0_0_0_4px_#BFD9F4]")}
                    style={{ background: c.hex }}
                  />
                ) : (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={pick}
                    className={cn("rounded-xl border px-3.5 py-2 text-sm", on ? "border-brand bg-brand-50 font-semibold text-brand" : "border-line hover:border-brand-200")}
                  >
                    {c.label}
                    {c.priceDelta ? <span className="ml-1 text-xs font-normal text-muted">+{formatINR(c.priceDelta)}</span> : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
        </div>
      )}

      {nameOnly && (
        <div className="space-y-5">
          {!multiName && (
          <div>
            <label htmlFor="name-to-print" className="mb-2 block text-sm font-bold">
              {product.type === "Name Pen" ? "Name or text to engrave" : "Name to print"}
            </label>
            <input
              id="name-to-print"
              value={name}
              maxLength={22}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(false);
              }}
              placeholder="e.g. Arjun"
              aria-invalid={nameError}
              aria-describedby="name-help"
              className={cn("h-12 w-full rounded-xl border px-4 text-base focus:outline-none focus:ring-2 focus:ring-brand-300", nameError ? "border-sale" : "border-line")}
            />
            <p id="name-help" className={cn("mt-1.5 text-xs", nameError ? "text-sale" : "text-muted")}>
              {nameError ? "Please type the name to print." : `Up to 22 letters · ${22 - name.length} left`}
            </p>
          </div>
          )}
          {multiName && (
            <PencilNames
              names={names}
              missing={missing}
              kind={nameKind}
              unitWord={unitWord}
              packSize={Number(size.label.match(/\d+/)?.[0] ?? product.packSize ?? 1)}
              colour={colour?.id ?? "black"}
              onChange={(id, patch) => {
                setNames((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
                if (patch.text) setMissing((m) => m.filter((k) => k !== id));
              }}
              onAdd={() => setNames((list) => [...list, { id: Math.max(...list.map((x) => x.id)) + 1, text: "", packs: 1 }])}
              onRemove={(id) => setNames((list) => list.filter((x) => x.id !== id))}
            />
          )}
          {/* the monogram nameplate: a live 3D preview of the name in the chosen mirror finish */}
          {!multiName && product.slug.includes("monogram") && (
            <div className="aspect-square overflow-hidden rounded-2xl sm:aspect-[4/3]" role="img" aria-label={`3D preview of your nameplate: ${name.trim() || "Your name"}`}>
              <Viewer3D art={BLANK_ART} model="monogram" label={name.trim()} ids={{ finish: colour?.id ?? "gold" }} w={size.widthIn} h={size.heightIn} />
            </div>
          )}
          {!multiName && !product.slug.includes("monogram") && (
          <NamePreview
            text={name.trim() || "Your name"}
            kind={product.slug.includes("pencil") ? "pencil" : product.slug.includes("monogram") ? "monogram" : product.slug.includes("illusion") ? "lamp" : "pen"}
            colour={colour?.id ?? "black"}
            light={opts.light}
          />
          )}
        </div>
      )}

      {multiName && (
        <p aria-live="polite" className="text-sm">
          <span className="font-bold">
            Total {formatINR(lp.total)}
          </span>{" "}
          <span className="text-muted">
            · {totalPacks} {totalPacks === 1 ? unitWord : `${unitWord}s`} for {names.length} {names.length === 1 ? "name" : "names"}
          </span>
          {lp.pct > 0 && <span className="ml-2 text-success">You save {formatINR(lp.bulkSaving)} ({lp.pct}% bulk discount)</span>}
        </p>
      )}

      {/* Quantity */}
      {!multiName && (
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
      </div>
      )}

      {editing && (
        <p className="rounded-xl bg-accent-50 p-3 text-sm">
          You&apos;re editing an item in your cart. Saving will update it.
        </p>
      )}

      <button ref={ctaRef} type="button" onClick={primaryAction} {...(nameOnly ? {} : preloadEditor)} className="btn-primary w-full py-4 text-base">
        {nameOnly ? <ShoppingCart className="size-5" aria-hidden="true" /> : <Palette className="size-5" aria-hidden="true" />}
        {nameOnly ? (editing ? "Update cart" : "Add to cart") : editing ? "Edit your design" : "Personalise & add to cart"}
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
        <button type="button" tabIndex={ctaVisible ? -1 : 0} onClick={primaryAction} {...(nameOnly ? {} : preloadEditor)} className="btn-primary px-5 py-3">
          {nameOnly ? <ShoppingCart className="size-4" aria-hidden="true" /> : <Palette className="size-4" aria-hidden="true" />} {nameOnly ? "Add to cart" : editing ? "Edit design" : "Personalise"}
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

      {editorOpen && profile.panels && (
        <PanelMugEditor
          product={product}
          details={detailsFor(product)}
          sizeId={size.id}
          quantity={qty}
          quoteFor={quoteFor}
          startOptions={opts}
          initial={initialDesign}
          onClose={() => setEditorOpen(false)}
          onSave={onSave}
        />
      )}
      {editorOpen && !profile.panels && (
        <Editor
          product={{
            id: product.id,
            type: product.type,
            basedOn: product.basedOn,
            disabledOptions: product.disabledOptions,
            designs: designsFor(product),
            slug: product.slug,
            name: product.name,
            category: product.category,
            slots: product.personalisation.photoSlots,
            allowText: product.personalisation.allowText,
            mockup: product.personalisation.mockup,
            sizes: product.sizes,
            maxQuantity: product.maxQuantity,
            rating: product.rating,
            reviewCount: product.reviewCount,
            dispatchDays: product.dispatchDays,
            view3d: product.view3d,
            description: product.description,
            highlights: product.highlights,
            shortDescription: product.shortDescription,
            popular: product.popular,
            newIn: product.newIn,
            images: product.images,
            details: detailsFor(product),
          }}
          sizeId={size.id}
          finishId={editing?.finishId as Finish["id"] | undefined}
          quantity={qty}
          quoteFor={quoteFor}
          shape={shape?.id ?? "rectangle"}
          preset={initialDesign ? undefined : preset}
          startOptions={opts}
          initial={initialDesign}
          onClose={() => setEditorOpen(false)}
          onSave={onSave}
        />
      )}
    </div>
  );
}

function parsePreset(sp: URLSearchParams): EditorPreset {
  const n = Number(sp.get("n"));
  const shape = sp.get("shape");
  const gap = sp.get("gap");
  const bg = sp.get("bg");
  return {
    count: Number.isFinite(n) && n > 0 ? Math.round(n) : undefined,
    layoutId: sp.get("layout") ?? undefined,
    orientation: shape === "portrait" || shape === "landscape" || shape === "square" ? shape : undefined,
    gap: gap === "none" || gap === "thin" || gap === "wide" ? gap : undefined,
    background: bg && /^#[0-9a-f]{6}$/i.test(bg) ? bg : undefined,
    openPhotos: sp.get("photos") === "1",
  };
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

/** live preview of the name on the product, in the chosen colour */
function NamePreview({ text, kind, colour, light }: { text: string; kind: "pen" | "pencil" | "monogram" | "lamp"; colour: string; light?: string }) {
  const body: Record<string, string> = { black: "#232323", silver: "#C9CDD2", navy: "#1F3A6E", red: "#B3202B", rose: "#D9A08A", natural: "#E3C08F", gold: "#D4A73C" };
  const mixed = ["#E9504F", "#F2B705", "#2FA66B", "#3A86E0"];
  const pale = ["silver", "natural", "rose"].includes(colour);
  const tone: Record<string, [string, string]> = { gold: ["#F6E27A", "#B8892A"], silver: ["#F4F6F8", "#8E959D"], rose: ["#F7C9B6", "#BE7F69"] };
  const [t1, t2] = tone[colour] ?? tone.gold;
  return (
    <div className={cn("rounded-2xl p-4", kind === "lamp" ? "bg-[#0F1626]" : "bg-surface")} role="img" aria-label={`Preview: ${text}`}>
      {kind === "pen" && (
        <svg viewBox="0 0 400 70" className="w-full">
          <rect x="20" y="24" width="300" height="22" rx="11" fill={body[colour] ?? "#232323"} />
          <rect x="26" y="19" width="120" height="4" rx="2" fill="#B8BCC2" />
          <rect x="60" y="21" width="10" height="28" rx="3" fill="#B8BCC2" />
          <path d="M320 26 L368 33 Q372 35 368 37 L320 44 Z" fill="#B8BCC2" />
          <circle cx="370" cy="35" r="2" fill="#555" />
          <text x="200" y="39.5" textAnchor="middle" fontSize="13" fontFamily="Georgia, serif" fontStyle="italic" fill={pale ? "#3a3a3a" : "#F1F1F1"}>
            {text}
          </text>
        </svg>
      )}
      {kind === "pencil" && (
        <svg viewBox="0 0 400 116" className="w-full">
          {[0, 1, 2].map((i) => {
            const fill = colour === "mixed" ? mixed[i] : (body[colour] ?? "#232323");
            const y = 12 + i * 34;
            return (
              <g key={i}>
                <rect x="40" y={y} width="290" height="22" fill={fill} />
                <rect x="20" y={y} width="20" height="22" rx="4" fill="#F28B9B" />
                <rect x="36" y={y} width="8" height="22" fill="#C9CDD2" />
                <path d={`M330 ${y} L372 ${y + 11} L330 ${y + 22} Z`} fill="#E8C9A0" />
                <path d={`M362 ${y + 8.3} L372 ${y + 11} L362 ${y + 13.7} Z`} fill="#333" />
                <text x="185" y={y + 15.5} textAnchor="middle" fontSize="12" fontWeight="700" letterSpacing="2" fill={colour === "natural" ? "#3a2a18" : "#FFFFFF"}>
                  {text.toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      {kind === "monogram" && (
        <svg viewBox="0 0 400 200" className="w-full">
          <defs>
            <linearGradient id="mono-tone" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={t1} />
              <stop offset="1" stopColor={t2} />
            </linearGradient>
          </defs>
          <rect x="110" y="10" width="180" height="180" rx="8" fill="#5B3B2A" />
          <text x="200" y="160" textAnchor="middle" fontSize="170" fontWeight="700" fontFamily="Georgia, serif" fill="url(#mono-tone)">
            {text.trim().charAt(0).toUpperCase() || "A"}
          </text>
          <rect x="60" y="92" width="280" height="38" rx="4" fill="#1B1B1B" opacity=".85" />
          <text x="200" y="118" textAnchor="middle" fontSize="20" fontWeight="700" letterSpacing="3" fill="url(#mono-tone)">
            {text.toUpperCase()}
          </text>
        </svg>
      )}
      {kind === "lamp" && (
        <svg viewBox="0 0 400 200" className="w-full">
          <defs>
            <linearGradient id="lamp-glow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={light === "rgb" ? "#FF6B8B" : "#FFE1A8"} />
              <stop offset=".5" stopColor={light === "rgb" ? "#7C9CFF" : "#FFD38A"} />
              <stop offset="1" stopColor={light === "rgb" ? "#5BE3B0" : "#FFC56B"} />
            </linearGradient>
          </defs>
          <path d="M90 30 H310 V160 H90 Z" fill="#fff" opacity=".04" stroke="#fff" strokeOpacity=".12" />
          <text x="200" y="108" textAnchor="middle" fontSize="44" fontStyle="italic" fontFamily="Georgia, serif" fill="none" stroke="url(#lamp-glow)" strokeWidth="1.6">
            {text}
          </text>
          <rect x="120" y="162" width="160" height="22" rx="6" fill="#2A2A2A" />
          <rect x="120" y="162" width="160" height="4" rx="2" fill="url(#lamp-glow)" opacity=".8" />
        </svg>
      )}
    </div>
  );
}

type PencilName = { id: number; text: string; packs: number };

/** name pencils and pens: a card per name with its own live preview, text and quantity */
function PencilNames({
  names,
  missing,
  kind,
  unitWord,
  packSize,
  colour,
  onChange,
  onAdd,
  onRemove,
}: {
  names: PencilName[];
  missing: number[];
  kind: "pencil" | "pen";
  unitWord: string;
  packSize: number;
  colour: string;
  onChange: (id: number, patch: Partial<PencilName>) => void;
  onAdd: () => void;
  onRemove: (id: number) => void;
}) {
  const fills: Record<string, string> = { black: "#1E1E1E", natural: "#E3C08F", silver: "#C9CDD2", navy: "#1F3A6E", red: "#B3202B", rose: "#D9A08A" };
  const mixed = ["#1E1E1E", "#2F6FE0", "#E9504F", "#2FA66B", "#F2B705"];
  return (
    <div className="space-y-4">
      {names.map((n, i) => {
        const bad = missing.includes(n.id);
        const fill = colour === "mixed" ? mixed[i % mixed.length] : (fills[colour] ?? "#1E1E1E");
        return (
          <section key={n.id} aria-label={`Name ${i + 1}`} className="rounded-2xl border border-brand-300 bg-white p-4 shadow-soft sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-brand-900">Name {i + 1}</h3>
              {names.length > 1 && (
                <button type="button" onClick={() => onRemove(n.id)} className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-brand-50 hover:text-ink" aria-label={`Remove name ${i + 1}`}>
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="space-y-4 rounded-xl bg-brand-50 p-4 ring-1 ring-brand-200">
              <div className="rounded-lg bg-white px-2 py-3">
                {kind === "pencil" ? (
                  <PencilBar text={n.text.trim() || "YOUR NAME"} fill={fill} ink={colour === "natural" ? "#3a2a18" : "#FFFFFF"} />
                ) : (
                  <PenBar text={n.text.trim() || "Your name"} fill={fill} ink={["silver", "rose"].includes(colour) ? "#3a3a3a" : "#F1F1F1"} />
                )}
              </div>
              <p className="rounded-md bg-brand-900 py-1.5 text-center text-sm font-medium text-white">
                {kind === "pencil" ? `Each pack contains ${packSize} pencils` : packSize > 1 ? `Each set contains ${packSize} pens, all engraved` : "Laser engraved along the barrel"}
              </p>
              <div className="grid grid-cols-[1fr_7.5rem] gap-3 sm:grid-cols-[1fr_9rem]">
                <div>
                  <label htmlFor={`pencil-name-${n.id}`} className="mb-1.5 block text-sm font-bold">
                    Your text:
                  </label>
                  <input
                    id={`pencil-name-${n.id}`}
                    value={n.text}
                    maxLength={kind === "pencil" ? 18 : 22}
                    onChange={(e) => onChange(n.id, { text: e.target.value })}
                    placeholder="e.g. Arjun"
                    aria-invalid={bad}
                    className={cn("h-12 w-full rounded-xl border bg-white px-4 text-base placeholder:normal-case", kind === "pencil" && "uppercase", " focus:outline-none focus:ring-2 focus:ring-brand-300", bad ? "border-sale" : "border-brand-300")}
                  />
                </div>
                <div>
                  <label htmlFor={`pencil-packs-${n.id}`} className="mb-1.5 block text-sm font-bold">
                    {kind === "pencil" ? "Packs:" : "Qty:"}
                  </label>
                  <select
                    id={`pencil-packs-${n.id}`}
                    value={n.packs}
                    onChange={(e) => onChange(n.id, { packs: Number(e.target.value) })}
                    className="h-12 w-full cursor-pointer rounded-xl border border-brand-300 bg-white px-3 text-base font-semibold text-brand focus:outline-none focus:ring-2 focus:ring-brand-300"
                  >
                    {Array.from({ length: 10 }, (_, k) => (
                      <option key={k + 1} value={k + 1}>
                        {k + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {bad && <p className="text-xs text-sale">Please type the name for this {unitWord}.</p>}
            </div>
          </section>
        );
      })}
      {names.length < 10 && (
        <div className="flex justify-center">
          <button type="button" onClick={onAdd} className="btn-outline px-5 py-3 text-[15px]">
            <Plus className="size-5" aria-hidden="true" /> Add another name
          </button>
        </div>
      )}
    </div>
  );
}

/** one pencil, lying flat, with the name printed near the end */
function PencilBar({ text, fill, ink }: { text: string; fill: string; ink: string }) {
  const shine = `pencil-shine-${useId()}`;
  return (
    <svg viewBox="0 0 400 44" className="w-full" role="img" aria-label={`Pencil printed with ${text}`}>
      <defs>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <path d="M2 22 L40 8 L40 36 Z" fill="#E8C9A0" />
      <path d="M2 22 L14 17.6 L14 26.4 Z" fill="#333" />
      <rect x="40" y="8" width="300" height="28" fill={fill} />
      <rect x="340" y="8" width="16" height="28" fill="#C9CDD2" />
      <rect x="356" y="8" width="40" height="28" rx="6" fill="#F28B9B" />
      <rect x="40" y="8" width="356" height="28" fill={`url(#${shine})`} />
      <text x="330" y="27.5" textAnchor="end" fontSize="15" fontWeight="800" letterSpacing="1.5" fontFamily="Arial, Helvetica, sans-serif" fill={ink}>
        {text.toUpperCase()}
      </text>
    </svg>
  );
}

/** one metal pen, lying flat, with the engraving along the barrel */
function PenBar({ text, fill, ink }: { text: string; fill: string; ink: string }) {
  const shine = `pen-shine-${useId()}`;
  return (
    <svg viewBox="0 0 400 44" className="w-full" role="img" aria-label={`Pen engraved with ${text}`}>
      <defs>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <rect x="8" y="10" width="318" height="24" rx="12" fill={fill} />
      <rect x="8" y="10" width="318" height="24" rx="12" fill={`url(#${shine})`} />
      <rect x="14" y="5" width="120" height="5" rx="2.5" fill="#B8BCC2" />
      <rect x="54" y="8" width="9" height="28" rx="3" fill="#B8BCC2" />
      <path d="M326 12 L384 20 Q390 22 384 24 L326 32 Z" fill="#B8BCC2" />
      <circle cx="387" cy="22" r="2" fill="#555" />
      <text x="200" y="27" textAnchor="middle" fontSize="14" fontFamily="Georgia, serif" fontStyle="italic" fill={ink}>
        {text}
      </text>
    </svg>
  );
}
