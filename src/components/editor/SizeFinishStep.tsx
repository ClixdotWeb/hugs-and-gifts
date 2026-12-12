"use client";

import dynamic from "next/dynamic";
import { AlertTriangle, BadgeCheck, Box, Check, ChevronDown, Gem, Image as ImageIcon, Layers, Minus, Pencil, Pin, Plus, RotateCcw, ShieldCheck, ShoppingCart, Smartphone, Star, Truck } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { DeliveryEstimator } from "@/components/product/DeliveryEstimator";
import { PhonePicker } from "@/components/product/PhonePicker";
import { FINISHES, type FeatureIcon, type FinishId } from "@/data/finishes";
import { TEE_SIZE_CHART, type OptionGroup, type ProductProfile } from "@/data/product-profiles";
import type { SizeOption } from "@/data/types";
import { PriceTag } from "@/components/ui/PriceTag";
import { Badge } from "@/components/ui/Badge";
import { bulkTiers } from "@/lib/pricing";
import { ProductDetailRows } from "@/components/product/ProductDetailRows";
import type { DetailRow } from "@/data/product-details";
import { cn, formatINR } from "@/lib/format";
import { mugShape } from "./mug";
import { viewerLook } from "./model-look";


const Viewer3D = dynamic(() => import("./Viewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#ECEAE7]">
      <p className="text-[13px] text-muted">Building the 3D view...</p>
    </div>
  ),
});

/**
 * Step 2 of the editor, "Size & finish" (layout and states follow the reference spec):
 * - left: toolbar ("Re-edit" + On a wall | 3D toggle) over a viewer card;
 *   "On a wall" = a styled room with the piece hung at its true relative size and dimension
 *   callouts; "3D" = a real-time WebGL model of the chosen finish (Viewer3D).
 * - right: finish tiles, size grid (+ orientation), feature strip, price row, quantity +
 *   Add to cart, and the delivery / reviews / promise accordion.
 */

export type Orientation = "Portrait" | "Landscape" | "Square";
export interface Quote {
  unit: number;
  mrp?: number;
  total: number;
  pct: number;
}

const BLUE = "var(--color-brand)";

export function SizeFinishStep({
  art,
  about,
  details,
  rating,
  reviewCount,
  dispatchDays,
  finishes,
  profile,
  options,
  onOption,
  sizes,
  sizeId,
  onSize,
  finishId,
  onFinish,
  orientation,
  orientations,
  onOrientation,
  printW,
  shape,
  slots,
  photoCount = 1,
  printH,
  qty,
  maxQty,
  onQty,
  quote,
  quoteFor,
  warnings,
  saving,
  ctaLabel,
  onAdd,
  onReEdit,
  mockup,
}: {
  art: string;
  rating: number;
  reviewCount: number;
  dispatchDays: number;
  /** wall print with the finish choice, wall view and finish 3D models */
  finishes: boolean;
  /** what this kind of product offers (views, options, features), see data/product-profiles.ts */
  profile: ProductProfile;
  options: Record<string, string>;
  onOption: (group: string, choice: string) => void;
  sizes: SizeOption[];
  sizeId: string;
  onSize: (id: string) => void;
  finishId?: FinishId;
  onFinish: (id: FinishId) => void;
  orientation: Orientation;
  orientations: Orientation[];
  onOrientation: (o: Orientation) => void;
  /** current print size in inches (after orientation) */
  /** product text for the details card (description, highlights) */
  about?: { slug: string; name?: string; short?: string; popular?: boolean; newIn?: boolean; description?: string; highlights?: string[] };
  /** photo rows explaining the product (the same section as on its product page) */
  details?: { rows: DetailRow[]; images: string[]; name: string };
  printW: number;
  /** the print's outline (round clocks and keychains) */
  shape?: string;
  /** where each photo sits (multi-frame sets) */
  slots?: { x: number; y: number; w: number; h: number }[];
  /** photos in the design (mugs show a button per side) */
  photoCount?: number;
  printH: number;
  qty: number;
  maxQty: number;
  onQty: (n: number) => void;
  quote: Quote;
  quoteFor: (sizeId: string) => Quote;
  warnings: React.ReactNode;
  saving: boolean;
  ctaLabel: string;
  onAdd: () => void;
  onReEdit: () => void;
  /** product photo-mockup canvas for products without the wall view */
  mockup: React.ReactNode;
}) {
  const [view, setView] = useState(profile.views[0]);
  const [chart, setChart] = useState(false);
  const look = viewerLook(profile, options, finishes ? finishId : undefined);
  const features = FINISHES.find((f) => f.id === finishId && finishes)?.features ?? profile.features;
  const [more, setMore] = useState(false);
  const dims = (s: SizeOption) => {
    const a = Math.min(s.widthIn, s.heightIn);
    const b = Math.max(s.widthIn, s.heightIn);
    return orientation === "Landscape" ? [b, a] : orientation === "Square" ? [a, a] : [a, b];
  };
  const toggle = profile.views;

  return (
    <>
    <div className={cn("mx-auto grid w-full max-w-[1500px] gap-8 bg-white px-4 pb-10 pt-2 text-ink sm:px-8 lg:grid-cols-[minmax(0,750px)_minmax(0,700px)] lg:justify-center lg:gap-12")}>
      {/* ── viewer ── */}
      <div className="min-w-0 lg:sticky lg:top-2 lg:self-start">
        <div className="mb-4 flex items-center justify-between gap-3">
          <button type="button" onClick={onReEdit} className="btn-outline px-4 py-2">
            <Pencil className="size-4" aria-hidden="true" /> Re-edit
          </button>
          {toggle.length > 1 && (
          <div className="flex rounded-full bg-surface p-1 ring-1 ring-line" role="tablist" aria-label="View">
            {toggle.map((v) => {
              const on = view === v;
              return (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setView(v)}
                  className={cn("inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-all", on ? "bg-white text-brand shadow-soft" : "text-muted hover:text-ink")}
                >
                  {v === "3d" ? <Box className="size-[18px]" aria-hidden="true" /> : <ImageIcon className="size-[18px]" aria-hidden="true" />}
                  {v === "wall" ? "On a wall" : v === "product" ? "Product" : "3D"}
                </button>
              );
            })}
          </div>
          )}
        </div>

        <div className="relative aspect-[75/73] overflow-hidden rounded-3xl bg-surface">
          {view === "wall" ? (
            <div className="relative z-10 size-full"><WallView art={art} printW={printW} printH={printH} finish={finishId} /></div>
          ) : view === "3d" ? (
            <div className="relative z-10 size-full" role="img" aria-label="3D view of your design. Drag to turn it all the way round.">
              <Viewer3D
                art={art}
                {...look}
                shape={shape}
                slots={slots}
                phone={profile.id === "phone" ? sizeId : undefined}
                sides={photoCount}
                w={printW}
                h={printH}
              />
            </div>
          ) : null}
          {/* the product photo is drawn once when this step opens, so it stays mounted behind the other views */}
          <div className={cn("absolute inset-0 flex items-center justify-center", profile.model3d === "mug" ? "bg-[linear-gradient(180deg,#dfe2e1_0%,#e9eae8_62%,#eeeeec_63%,#f3f3f1_100%)]" : "bg-surface p-6", view !== "product" && "invisible")} aria-hidden={view !== "product"}>
            {mockup}
          </div>
        </div>
      </div>

      {/* ── configurator ── */}
      <div className="min-w-0 space-y-6">
        {/* the same header as the product page */}
        {about?.name && (
          <div>
            {(about.popular || about.newIn || !!quote.mrp) && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {about.popular && <Badge tone="brand">Bestseller</Badge>}
                {about.newIn && <Badge tone="new">New</Badge>}
                {!!quote.mrp && <Badge tone="sale">Sale</Badge>}
              </div>
            )}
            <p className="font-heading text-[22px] font-bold leading-tight text-brand-900 sm:text-[30px] lg:text-4xl">{about.name}</p>
            {reviewCount > 0 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
              <span className="flex" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={cn("size-4", n <= Math.round(rating) ? "fill-brand-500 text-brand-500" : "text-line")} aria-hidden="true" />
                ))}
              </span>
              {rating.toFixed(1)} · {reviewCount} reviews
            </p>
            ) : (
              <p className="mt-2 text-sm text-muted">New in · no reviews yet</p>
            )}
            {about.short && <p className="mt-2 text-sm text-muted sm:mt-3 sm:text-base">{about.short}</p>}
          </div>
        )}

        {/* price, as on the product page */}
        <div className="space-y-1">
          <PriceTag price={quote.unit} mrp={quote.mrp} unit="Each" size="lg" />
          <p className="text-xs text-muted">Inclusive of all taxes · Free shipping</p>
        </div>

        {/* buy more, save more */}
        <div className="rounded-2xl bg-brand-50 px-4 py-3.5 ring-1 ring-brand-200">
          <p className="text-sm font-bold uppercase tracking-[0.08em] text-brand-900">Buy more, save more</p>
          <ul className="mt-1.5 space-y-1 text-sm">
            {bulkTiers
              .slice()
              .reverse()
              .map((t) => (
                <li key={t.min} className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                  Buy any <b>{t.min} or more</b> @ <b className="tabular-nums">{formatINR(Math.round(quote.unit * (1 - t.percentOff / 100)))}</b> each
                </li>
              ))}
          </ul>
        </div>

        {finishes && (
          <div className="border-b border-line pb-6">
            <p className="mb-2 text-sm font-bold">Finish</p>
            <div className="grid grid-cols-5 gap-3">
              {FINISHES.map((f) => {
                const on = f.id === finishId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onFinish(f.id)}
                    className={cn(
                      "flex h-[95px] flex-col items-center justify-center gap-2.5 rounded-xl border bg-white text-[15px] font-medium transition-all",
                      on ? "border-2 border-brand text-brand ring-2 ring-brand/20" : "border-line text-ink hover:border-brand-200",
                    )}
                  >
                    <FinishIcon id={f.id} />
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {profile.id === "phone" && (
          <div className="border-b border-line pb-6">
            <PhonePicker sizeId={sizeId} sizes={sizes} onChange={onSize} />
          </div>
        )}

        {profile.id !== "phone" && (sizes.length > 1 || orientations.length > 1) && (
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-bold">{finishes ? "Size in inches" : profile.sizeTitle}</p>
            {profile.sizeChart && (
              <button type="button" onClick={() => setChart((c) => !c)} aria-expanded={chart} className="text-sm font-medium underline underline-offset-4" style={{ color: BLUE }}>
                Size chart
              </button>
            )}
            {orientations.length > 1 && (
              <label className="relative inline-flex h-9 items-center rounded-full bg-brand-50" style={{ color: BLUE }}>
                <Smartphone className={cn("pointer-events-none absolute left-3 size-4", orientation === "Landscape" && "rotate-90")} aria-hidden="true" />
                <span className="sr-only">Orientation</span>
                <select
                  value={orientation}
                  onChange={(e) => onOrientation(e.target.value as Orientation)}
                  className="h-9 cursor-pointer appearance-none rounded-full bg-transparent pl-9 pr-9 text-[15px] font-medium focus:outline-none focus:ring-2 focus:ring-brand/30"
                >
                  {orientations.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 size-4" aria-hidden="true" />
              </label>
            )}
          </div>
          <AutoHeight depKey={`${finishId}-${sizes.length}-${orientation}`}>
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {sizes.map((s) => {
                const on = s.id === sizeId;
                const q = quoteFor(s.id);
                const [w, h] = dims(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onSize(s.id)}
                    className={cn(
                      "relative flex min-h-[78px] flex-col justify-center gap-1.5 rounded-xl border px-3.5 py-3 text-left transition-colors",
                      on ? "border-2 border-brand bg-brand-50" : "border-line bg-white hover:border-brand-200",
                    )}
                  >
                    {on && (
                      <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full text-white ring-2 ring-white" style={{ background: BLUE }} aria-hidden="true">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                    <span className="block leading-none" style={on ? { color: BLUE } : undefined}>
                      {finishes ? (
                        <>
                          <span className="text-xl font-semibold tabular-nums">
                            {w} × {h}
                          </span>
                          <span className="ml-1 text-xs text-muted">in</span>
                        </>
                      ) : (
                        <span className="text-base font-semibold">{s.label}</span>
                      )}
                    </span>
                    <span className="flex items-center gap-2 text-sm tabular-nums">
                      <span className={cn("rounded-md px-1.5 py-0.5 font-bold", on ? "text-white" : "bg-surface text-ink")} style={on ? { background: BLUE } : undefined}>
                        {formatINR(q.unit)}
                      </span>
                      {q.mrp && <span className="text-[13px] text-muted line-through">{formatINR(q.mrp)}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </AutoHeight>
          {chart && <SizeChart />}
        </div>
        )}

        {profile.options.map((g) => (
          <OptionPicker key={g.id} group={g} value={options[g.id] ?? g.defaultId} onChange={(c) => onOption(g.id, c)} />
        ))}



        {features.length > 0 && (
          <ul className="flex flex-wrap items-center gap-x-1 gap-y-2 rounded-2xl bg-surface px-2 py-3">
            {features.map((f, i) => (
              <li key={f.text} className={cn("flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-2 text-center text-xs font-semibold text-ink sm:text-sm", i > 0 && "sm:border-l sm:border-line")}>
                <FeatureGlyph icon={f.icon} />
                {f.text}
              </li>
            ))}
          </ul>
        )}

        {warnings}

        {/* quantity + total, then the button, as on the product page */}
        <div>
          <p className="mb-2 text-sm font-bold" id="step2-qty">
            Quantity
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-line" role="group" aria-labelledby="step2-qty">
              <button type="button" onClick={() => onQty(Math.max(1, qty - 1))} disabled={qty <= 1} className="p-2.5 disabled:opacity-35" aria-label="Decrease quantity">
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="w-12 text-center font-semibold tabular-nums" aria-live="polite">
                {qty}
              </span>
              <button type="button" onClick={() => onQty(Math.min(maxQty, qty + 1))} disabled={qty >= maxQty} className="p-2.5 disabled:opacity-35" aria-label="Increase quantity">
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div aria-live="polite" className="text-sm">
              <span className="font-bold">Total {formatINR(quote.total)}</span>
              {quote.mrp && <span className="ml-2 text-muted line-through">{formatINR(quote.mrp * qty)}</span>}
              {quote.pct > 0 && <span className="ml-2 text-success">Includes {quote.pct}% bulk discount</span>}
            </div>
          </div>
        </div>

        <button type="button" onClick={onAdd} disabled={saving} className="btn-primary w-full py-4 text-base">
          <ShoppingCart className="size-5" aria-hidden="true" /> {ctaLabel}
        </button>

        <ProductInfo
          about={about}
          profile={profile}
          sizeLabel={sizes.find((s) => s.id === sizeId)?.label}
          printW={printW}
          printH={printH}
          photoCount={photoCount}
          colour={(() => {
            const g = profile.options.find((x) => x.id === "colour");
            const label = g?.choices.find((c) => c.id === (options.colour ?? g.defaultId))?.label;
            if (!label) return undefined;
            if (!profile.options.some((x) => x.id === "style")) return `${label} until warm`;
            return (options.style ?? "accent") === "full" ? `${label}, whole mug` : `${label} inside & handle`;
          })()}
          dispatchDays={dispatchDays}
        />

        <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex w-full items-center gap-4 px-4 py-4 text-left">
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-xl bg-brand text-white">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold">Check delivery, reviews &amp; more</span>
              <span className="block text-[13px] text-muted">Pincode, reviews, our promise</span>
            </span>
            <ChevronDown className={cn("size-5 transition-transform", more && "rotate-180")} style={{ color: BLUE }} aria-hidden="true" />
          </button>
          {more && (
            <div className="space-y-4 border-t border-brand-200 bg-white/60 p-4">
              <DeliveryEstimator dispatchDays={dispatchDays} />
              <p className="flex items-center gap-2 text-sm">
                <Star className="size-4 fill-brand text-brand" aria-hidden="true" />
                {reviewCount > 0 ? (
                  <>
                    <b>{rating.toFixed(1)}</b> from {reviewCount} reviews of this product
                  </>
                ) : (
                  "No reviews yet"
                )}
              </p>
              <ul className="space-y-2 text-sm text-ink">
                <li className="flex gap-2">
                  <Truck className="size-4 shrink-0" style={{ color: BLUE }} aria-hidden="true" /> Printed and dispatched in {dispatchDays} working {dispatchDays === 1 ? "day" : "days"}, packed by hand.
                </li>
                <li className="flex gap-2">
                  <ShieldCheck className="size-4 shrink-0" style={{ color: BLUE }} aria-hidden="true" /> Not happy with the print? We reprint or refund it, no questions asked.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

    </div>

      {/* the product's photo-by-photo details, as on its product page (outside the grid, so the pinned preview stops above it) */}
      {details && details.rows.length > 0 && details.images.length > 0 && (
        <div className="mx-auto w-full max-w-[1500px] bg-white px-4 sm:px-8">
          <ProductDetailRows rows={details.rows} images={details.images} name={details.name} headingId="editor-details-heading" />
        </div>
      )}
    </>
  );
}

/** what the product is: a short description, its specifications, highlights and our promise */
function ProductInfo({
  about,
  profile,
  sizeLabel,
  printW,
  printH,
  photoCount,
  colour,
  dispatchDays,
}: {
  about?: { slug: string; name?: string; short?: string; popular?: boolean; newIn?: boolean; description?: string; highlights?: string[] };
  profile: ProductProfile;
  sizeLabel?: string;
  printW: number;
  printH: number;
  photoCount: number;
  colour?: string;
  dispatchDays: number;
}) {
  const mug = profile.model3d === "mug";
  const magic = about?.slug.includes("magic");
  const inch = (n: number) => `${+n.toFixed(1)} in`;
  const specs: [string, string][] = mug
    ? (() => {
        const { r, H } = mugShape(printW, printH, profile.look);
        return [
          ["Capacity", sizeLabel ?? "11 oz (330 ml)"],
          ["Mug size", `${inch(r * 2)} across · ${inch(H)} tall`],
          ["Material", magic ? "Ceramic with a heat-reveal coating" : "Ceramic, bright white glaze"],
          ["Print", `Wrap-around, ${inch(printW)} × ${inch(printH)}`],
          ["Your design", `${photoCount} ${photoCount === 1 ? "photo" : "photos"}${photoCount === 2 ? ", one each side" : ""}`],
          ...(colour ? ([["Colour", colour]] as [string, string][]) : []),
          ["Care", magic ? "Hand-wash to keep the colour change" : "Dishwasher & microwave safe"],
        ];
      })()
    : [
        ...(sizeLabel ? ([["Size", sizeLabel]] as [string, string][]) : []),
        ["Print area", `${inch(printW)} × ${inch(printH)}`],
        ["Your design", `${photoCount} ${photoCount === 1 ? "photo" : "photos"}`],
        ...(profile.features.length ? ([["Finish", profile.features.map((f) => f.text).join(" · ")]] as [string, string][]) : []),
      ];
  return (
    <section aria-labelledby="product-info-title" className="card p-5 sm:p-6">
      <h3 id="product-info-title" className="font-heading text-xl font-bold text-brand-900">
        Specifications
      </h3>
      {about?.description && <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">{about.description}</p>}

      <dl className="mt-4 divide-y divide-line rounded-2xl bg-surface/60 px-4 ring-1 ring-line">
        {specs.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      {!!about?.highlights?.length && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {about.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-ink">
              <Check className="mt-0.5 size-4 shrink-0" style={{ color: BLUE }} aria-hidden="true" />
              {h}
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
        {[
          { Icon: Truck, t: `Ships in ${dispatchDays} ${dispatchDays === 1 ? "day" : "days"}` },
          { Icon: BadgeCheck, t: "Hand-checked print" },
          { Icon: RotateCcw, t: "Easy returns" },
        ].map(({ Icon, t }) => (
          <li key={t} className="flex flex-col items-center gap-1.5 text-[13px] font-medium text-ink">
            <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 ring-1 ring-brand-200">
              <Icon className="size-[18px]" style={{ color: BLUE }} aria-hidden="true" />
            </span>
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** one product option: colour swatches, chips or a dropdown (pages) */
function OptionPicker({ group, value, onChange }: { group: OptionGroup; value: string; onChange: (id: string) => void }) {
  const chosen = group.choices.find((c) => c.id === value);
  const extra = (d?: number) => (d ? ` +${formatINR(d)}` : "");
  return (
    <fieldset className="border-b border-line pb-6">
      <legend className="mb-2 text-sm font-bold">
        {group.label}
        {group.kind === "swatch" && chosen && <span className="ml-2 font-normal text-muted">{chosen.label}</span>}
      </legend>
      {group.kind === "swatch" ? (
        <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={group.label}>
          {group.choices.map((c) => {
            const on = c.id === value;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={c.label}
                title={c.label}
                onClick={() => onChange(c.id)}
                className={cn("size-10 rounded-full border border-black/10 transition-shadow", on ? "shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-brand)]" : "hover:shadow-[0_0_0_2px_#fff,0_0_0_4px_#BFD9F4]")}
                style={{ background: c.hex }}
              />
            );
          })}
        </div>
      ) : group.kind === "chips" ? (
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={group.label}>
          {group.choices.map((c) => {
            const on = c.id === value;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(c.id)}
                className={cn("rounded-xl border px-4 py-2.5 text-[15px] font-medium transition-colors", on ? "border-2 border-brand bg-brand-50 text-brand" : "border-line hover:border-brand-200")}
              >
                {c.label}
                {c.priceDelta ? <span className="ml-1.5 text-sm font-normal text-muted">{extra(c.priceDelta)}</span> : null}
              </button>
            );
          })}
        </div>
      ) : (
        <label className="relative block max-w-xs">
          <span className="sr-only">{group.label}</span>
          <select value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-line bg-white px-4 pr-10 text-[15px] font-medium focus:outline-none focus:ring-2 focus:ring-brand/30">
            {group.choices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
                {extra(c.priceDelta)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" style={{ color: BLUE }} aria-hidden="true" />
        </label>
      )}
      {group.note && <p className="mt-2 text-sm text-muted">{group.note}</p>}
    </fieldset>
  );
}

function SizeChart() {
  return (
    <table className="mt-4 w-full overflow-hidden rounded-xl text-center text-sm">
      <caption className="mb-2 text-left text-sm text-muted">Garment measurements in inches</caption>
      <thead className="bg-brand-50">
        <tr>
          <th className="py-2 font-semibold">Size</th>
          <th className="py-2 font-semibold">Chest</th>
          <th className="py-2 font-semibold">Length</th>
        </tr>
      </thead>
      <tbody>
        {TEE_SIZE_CHART.map((r) => (
          <tr key={r.size} className="border-b border-line">
            <td className="py-2 font-medium">{r.size}</td>
            <td className="py-2 tabular-nums">{r.chest}</td>
            <td className="py-2 tabular-nums">{r.length}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** animates its height when the content changes (the size grid changes per finish) */
function AutoHeight({ children, depKey }: { children: React.ReactNode; depKey: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number | undefined>(undefined);
  // re-measure whenever the content changes (another finish has a different number of sizes)
  useLayoutEffect(() => {
    if (inner.current) setH(inner.current.offsetHeight);
  }, [depKey]);
  return (
    <div className="transition-[height] duration-300 ease-out" style={{ height: h }}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

function FeatureGlyph({ icon }: { icon: FeatureIcon }) {
  const cls = "size-[18px] shrink-0";
  const st = { color: BLUE };
  if (icon === "diamond") return <Gem className={cls} style={st} aria-hidden="true" />;
  if (icon === "layers") return <Layers className={cls} style={st} aria-hidden="true" />;
  if (icon === "stud") return <Pin className={cls} style={st} aria-hidden="true" />;
  if (icon === "frame")
    return (
      <svg viewBox="0 0 20 20" className={cls} style={st} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="2.5" y="2.5" width="15" height="15" rx="1.5" />
        <rect x="6" y="6" width="8" height="8" rx="0.5" />
      </svg>
    );
  if (icon === "hanger")
    return (
      <svg viewBox="0 0 20 20" className={cls} style={st} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 6.5a2 2 0 1 0-2-2" />
        <path d="M10 6.5v1.5L2.5 14h15L10 8" />
      </svg>
    );
  return (
    <svg viewBox="0 0 20 20" className={cls} style={st} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="2.5" y="4" width="11" height="4.5" rx="1.2" />
      <rect x="6.5" y="11" width="11" height="4.5" rx="1.2" />
    </svg>
  );
}

/** small product icons on the finish tiles */
function FinishIcon({ id }: { id: FinishId }) {
  if (id === "acrylic")
    return (
      <svg viewBox="0 0 44 36" className="h-9 w-11" aria-hidden="true">
        <defs>
          <linearGradient id="fi-acr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d7ecfd" />
            <stop offset="0.5" stopColor="#a9d2f5" />
            <stop offset="1" stopColor="#7fb8ea" />
          </linearGradient>
        </defs>
        <path d="M6 9 L36 5 L38 29 L8 32 Z" fill="url(#fi-acr)" stroke="#8fc3ee" />
        <path d="M12 26 L30 9" stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
        <path d="M36 5 L38 4 L40 28 L38 29 Z" fill="#9ccbe9" />
      </svg>
    );
  if (id === "black" || id === "white") {
    const black = id === "black";
    return (
      <svg viewBox="0 0 44 36" className="h-9 w-11" aria-hidden="true">
        <rect x="5" y="4" width="34" height="28" fill={black ? "#1b1b1b" : "#f7f7f5"} stroke={black ? "none" : "#d6d6d2"} />
        <rect x="10" y="9" width="24" height="18" fill={black ? "#ddd8cf" : "#dfe3e8"} />
        <path d="M10 9 L34 9 L34 11 L12 11 L12 27 L10 27Z" fill="#000" fillOpacity=".15" />
      </svg>
    );
  }
  if (id === "canvas")
    return (
      <svg viewBox="0 0 44 36" className="h-9 w-11" aria-hidden="true">
        <rect x="9" y="9" width="30" height="24" fill="#d9cdb3" />
        <rect x="5" y="5" width="30" height="24" fill="#efe5cf" />
        <path d="M35 5 L39 9 L39 33 L35 29Z" fill="#d6c7a7" />
        <path d="M5 29 L35 29 L39 33 L9 33Z" fill="#cdbd9b" />
      </svg>
    );
  return (
    <svg viewBox="0 0 44 36" className="h-9 w-11" aria-hidden="true">
      <rect x="4" y="4" width="36" height="28" rx="1" fill="#f6f8fa" stroke="#c8d0d8" />
      <rect x="9" y="9" width="26" height="18" fill="#a9c7e4" />
      <path d="M9 27 L17 18 L23 23 L27 20 L35 27Z" fill="#6d9ac4" />
      {[
        [6.5, 6.5],
        [37.5, 6.5],
        [6.5, 29.5],
        [37.5, 29.5],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#8b9198" />
      ))}
    </svg>
  );
}

/* ─────────────────────────── On a wall ─────────────────────────── */

function WallView({ art, printW, printH, finish }: { art: string; printW: number; printH: number; finish?: FinishId }) {
  const box = useRef<HTMLDivElement>(null);
  const [H, setH] = useState(730);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setH(e.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 10 × 14 takes about 30% of the viewer height; very large sizes are capped to fit
  const px = Math.min((H * 0.3) / 14, (H * 0.74) / Math.max(printW, printH));
  const w = printW * px;
  const h = printH * px;
  const cm = (n: number) => (n * 2.54).toFixed(1);
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  // keep the callouts clear of whatever surrounds the print (frame moulding, clear border)
  const pad = finish === "black" || finish === "white" ? 1.05 * px : finish === "floating" ? 0.05 * w : 0;

  return (
    <div ref={box} className="relative size-full overflow-hidden bg-[linear-gradient(180deg,#EDECEA_0%,#E4E2DF_100%)]">
      {/* soft light falling across the wall */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_45%_30%,rgba(255,255,255,0.55),transparent_70%)]" aria-hidden="true" />
      <RoomDecor />

      {/* the piece, centred, slightly above the middle */}
      <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out" style={{ width: w, height: h }}>
        {/* width callout */}
        <div className="absolute left-0 flex w-full items-center gap-2 text-[12px] font-medium text-ink" style={{ top: -30 - pad }}>
          <span className="h-px flex-1 bg-muted" />
          <span className="whitespace-nowrap">
            {fmt(printW)} inch ({cm(printW)} cm)
          </span>
          <span className="h-px flex-1 bg-muted" />
        </div>
        {/* height callout */}
        <div className="absolute top-0 flex h-full flex-col items-center gap-2 text-[12px] font-medium text-ink" style={{ left: -32 - pad }}>
          <span className="w-px flex-1 bg-muted" />
          <span className="rotate-180 whitespace-nowrap [writing-mode:vertical-rl]">
            {fmt(printH)} inch ({cm(printH)} cm)
          </span>
          <span className="w-px flex-1 bg-muted" />
        </div>
        <WallPiece art={art} w={w} h={h} px={px} finish={finish} />
      </div>
    </div>
  );
}

/** the piece as hung on the wall, drawn per finish, with a drop shadow down-right */
function WallPiece({ art, w, h, px, finish }: { art: string; w: number; h: number; px: number; finish?: FinishId }) {
  const uid = useId().replace(/:/g, "");
  const shadow = "drop-shadow(6px 10px 9px rgba(0,0,0,0.28)) drop-shadow(1px 2px 2px rgba(0,0,0,0.18))";

  if (finish === "black" || finish === "white") {
    const black = finish === "black";
    const m = 0.9 * px; // moulding
    const lip = 0.15 * px;
    const ow = w + 2 * (m + lip);
    const oh = h + 2 * (m + lip);
    const base = black ? "#1b1b1b" : "#f4f4f1";
    const rib = black ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.07)";
    const step = Math.max(1.6, px * 0.07);
    return (
      <svg width={ow} height={oh} viewBox={`0 0 ${ow} ${oh}`} className="absolute" style={{ left: -(m + lip), top: -(m + lip), filter: shadow, overflow: "visible" }} aria-hidden="true">
        <defs>
          <pattern id={`rh-${uid}`} width={4} height={step} patternUnits="userSpaceOnUse">
            <rect width={4} height={step} fill={base} />
            <rect width={4} height={step * 0.45} fill={rib} />
          </pattern>
          <pattern id={`rv-${uid}`} width={step} height={4} patternUnits="userSpaceOnUse">
            <rect width={step} height={4} fill={base} />
            <rect width={step * 0.45} height={4} fill={rib} />
          </pattern>
          <linearGradient id={`gl-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* mitred rails with ribs running along each side */}
        <polygon points={`0,0 ${ow},0 ${ow - m},${m} ${m},${m}`} fill={`url(#rh-${uid})`} />
        <polygon points={`0,${oh} ${ow},${oh} ${ow - m},${oh - m} ${m},${oh - m}`} fill={`url(#rh-${uid})`} />
        <polygon points={`0,0 ${m},${m} ${m},${oh - m} 0,${oh}`} fill={`url(#rv-${uid})`} />
        <polygon points={`${ow},0 ${ow - m},${m} ${ow - m},${oh - m} ${ow},${oh}`} fill={`url(#rv-${uid})`} />
        {/* light from the upper-left: lit top/left rails, shaded bottom/right */}
        <polygon points={`0,0 ${ow},0 ${ow - m},${m} ${m},${m}`} fill="#fff" fillOpacity={black ? 0.06 : 0.25} />
        <polygon points={`0,0 ${m},${m} ${m},${oh - m} 0,${oh}`} fill="#fff" fillOpacity={black ? 0.04 : 0.15} />
        <polygon points={`0,${oh} ${ow},${oh} ${ow - m},${oh - m} ${m},${oh - m}`} fill="#000" fillOpacity={black ? 0.25 : 0.06} />
        <polygon points={`${ow},0 ${ow - m},${m} ${ow - m},${oh - m} ${ow},${oh}`} fill="#000" fillOpacity={black ? 0.15 : 0.04} />
        {/* mitre joints */}
        {[
          [0, 0, m, m],
          [ow, 0, ow - m, m],
          [0, oh, m, oh - m],
          [ow, oh, ow - m, oh - m],
        ].map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#000" strokeOpacity={black ? 0.5 : 0.12} strokeWidth={0.8} />
        ))}
        {/* stepped inner lip */}
        <rect x={m} y={m} width={ow - 2 * m} height={oh - 2 * m} fill={black ? "#101010" : "#e8e8e4"} />
        {/* glossy laminated print, recessed */}
        <image href={art} x={m + lip} y={m + lip} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        <rect x={m + lip} y={m + lip} width={w} height={h} fill={`url(#gl-${uid})`} />
        <rect x={m + lip} y={m + lip} width={w} height={h} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth={Math.max(1, px * 0.08)} />
      </svg>
    );
  }

  if (finish === "floating") {
    const b = 0.05 * w;
    const pw = w + 2 * b;
    const ph = h + 2 * b;
    const r = Math.max(3, 0.3 * px);
    return (
      <svg width={pw} height={ph} viewBox={`0 0 ${pw} ${ph}`} className="absolute" style={{ left: -b, top: -b, overflow: "visible" }} aria-hidden="true">
        <defs>
          <radialGradient id={`st-${uid}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#f4f6f8" />
            <stop offset="0.6" stopColor="#c8ccd0" />
            <stop offset="1" stopColor="#8d9297" />
          </radialGradient>
          <linearGradient id={`fg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.75" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        {/* the panel floats: its shadow falls separately on the wall */}
        <rect x={b + px * 0.6} y={b + px * 0.9} width={w} height={h} fill="#000" opacity="0.22" style={{ filter: "blur(8px)" }} />
        <rect x="0" y="0" width={pw} height={ph} fill="#ffffff" fillOpacity="0.18" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.2" />
        <rect x="0.6" y="0.6" width={pw - 1.2} height={ph - 1.2} fill="none" stroke="#9ccbbd" strokeOpacity="0.55" strokeWidth="0.8" />
        <image href={art} x={b} y={b} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        <rect x="0" y="0" width={pw} height={ph} fill={`url(#fg-${uid})`} />
        {[
          [b / 2, b / 2],
          [pw - b / 2, b / 2],
          [b / 2, ph - b / 2],
          [pw - b / 2, ph - b / 2],
        ].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <circle cx={x + 1.5} cy={y + 2} r={r} fill="#000" opacity="0.25" />
            <circle cx={x} cy={y} r={r} fill={`url(#st-${uid})`} />
            <circle cx={x} cy={y} r={r * 0.32} fill="none" stroke="#3a3e44" strokeWidth={Math.max(0.8, r * 0.15)} />
          </g>
        ))}
      </svg>
    );
  }

  if (finish === "canvas") {
    const d = Math.max(3, 0.5 * px); // visible wrapped edge
    return (
      <svg width={w + d} height={h + d} viewBox={`0 0 ${w + d} ${h + d}`} className="absolute left-0 top-0" style={{ filter: shadow, overflow: "visible" }} aria-hidden="true">
        <defs>
          <pattern id={`wv-${uid}`} width="3" height="3" patternUnits="userSpaceOnUse">
            <rect width="3" height="1" fill="#000" fillOpacity="0.035" />
            <rect width="1" height="3" fill="#fff" fillOpacity="0.05" />
          </pattern>
          <clipPath id={`rc-${uid}`}>
            <polygon points={`${w},0 ${w + d},${d} ${w + d},${h + d} ${w},${h}`} />
          </clipPath>
          <clipPath id={`bc-${uid}`}>
            <polygon points={`0,${h} ${w},${h} ${w + d},${h + d} ${d},${h + d}`} />
          </clipPath>
        </defs>
        {/* gallery-wrapped edges: the image continues round the sides, mirrored */}
        <g clipPath={`url(#rc-${uid})`}>
          <image href={art} x={0} y={d / 2} width={w} height={h} preserveAspectRatio="xMidYMid slice" transform={`translate(${2 * w + d} 0) scale(-1 1)`} />
          <rect x={w} y="0" width={d} height={h + d} fill="#000" opacity="0.22" />
        </g>
        <g clipPath={`url(#bc-${uid})`}>
          <image href={art} x={d / 2} y={0} width={w} height={h} preserveAspectRatio="xMidYMid slice" transform={`translate(0 ${2 * h + d}) scale(1 -1)`} />
          <rect x="0" y={h} width={w + d} height={d} fill="#000" opacity="0.3" />
        </g>
        <image href={art} x="0" y="0" width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        <rect x="0" y="0" width={w} height={h} fill={`url(#wv-${uid})`} />
      </svg>
    );
  }

  // acrylic (and plain prints): glossy face-mounted slab with a thin aqua edge
  const e = Math.max(1.5, 0.12 * px);
  return (
    <svg width={w + e} height={h + e} viewBox={`0 0 ${w + e} ${h + e}`} className="absolute left-0 top-0" style={{ filter: shadow, overflow: "visible" }} aria-hidden="true">
      <defs>
        <linearGradient id={`ac-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.22" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`${w},0 ${w + e},${e} ${w + e},${h + e} ${w},${h}`} fill="#A8D8CC" fillOpacity="0.75" />
      <polygon points={`0,${h} ${w},${h} ${w + e},${h + e} ${e},${h + e}`} fill="#8fcab9" fillOpacity="0.8" />
      <image href={art} x="0" y="0" width={w} height={h} preserveAspectRatio="xMidYMid slice" />
      {finish === "acrylic" && <rect x="0" y="0" width={w} height={h} fill={`url(#ac-${uid})`} />}
      <rect x="0.5" y="0.5" width={w - 1} height={h - 1} fill="none" stroke="#fff" strokeOpacity="0.6" />
    </svg>
  );
}

/** cropped console-top decor along the bottom edge: rattan vase, sea-urchin ornament, glass bud vase on books */
function RoomDecor() {
  return (
    <svg viewBox="0 0 750 730" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <pattern id="rattan" width="14" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          <rect width="14" height="10" fill="#d9b98b" />
          <path d="M0 5 Q3.5 1 7 5 T14 5" stroke="#b48a57" strokeWidth="2.2" fill="none" />
          <path d="M0 10 Q3.5 6 7 10 T14 10" stroke="#e8cfa6" strokeWidth="1.4" fill="none" />
        </pattern>
        <radialGradient id="urchin" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#f6ecd8" />
          <stop offset="1" stopColor="#d7c19b" />
        </radialGradient>
        <linearGradient id="budvase" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#a6d936" />
          <stop offset="0.55" stopColor="#c9ee6a" />
          <stop offset="1" stopColor="#f7fbe9" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="floorshade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect x="0" y="600" width="750" height="130" fill="url(#floorshade)" />

      {/* bottom-left: woven rattan vase, cropped by the edge */}
      <g transform="translate(-40 600)">
        <ellipse cx="80" cy="132" rx="96" ry="10" fill="#000" opacity="0.1" />
        <path d="M30 0 Q12 40 18 80 Q26 130 80 134 Q134 130 142 80 Q148 40 130 0 Z" fill="url(#rattan)" />
        <path d="M30 0 Q12 40 18 80 Q26 130 80 134 Q134 130 142 80 Q148 40 130 0 Z" fill="none" stroke="#a87e4c" strokeOpacity=".5" strokeWidth="2" />
        <ellipse cx="80" cy="0" rx="50" ry="9" fill="#9d7445" />
        <path d="M60 2 Q90 -60 70 -120 M84 2 Q110 -50 128 -98 M72 2 Q60 -40 40 -86" stroke="#c9a56f" strokeWidth="2" fill="none" />
      </g>

      {/* bottom centre-right: cream spiky sea-urchin ornament */}
      <g transform="translate(470 655)">
        <ellipse cx="0" cy="52" rx="62" ry="8" fill="#000" opacity="0.1" />
        {Array.from({ length: 34 }, (_, i) => {
          const a = (i / 34) * Math.PI * 2;
          const len = 62 + (i % 3) * 8;
          return <line key={i} x1="0" y1="0" x2={Math.cos(a) * len} y2={Math.sin(a) * len * 0.82} stroke="#e4d2ad" strokeWidth="3" strokeLinecap="round" />;
        })}
        <ellipse cx="0" cy="0" rx="40" ry="34" fill="url(#urchin)" />
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * 24} cy={Math.sin(a) * 20} r="2" fill="#c8b085" />;
        })}
      </g>

      {/* bottom-right: lime-to-white glass bud vase with dried stems, on a small stack of books */}
      <g transform="translate(610 560)">
        <ellipse cx="45" cy="172" rx="90" ry="9" fill="#000" opacity="0.1" />
        <rect x="-20" y="138" width="150" height="20" rx="2" fill="#e9e4da" />
        <rect x="-20" y="155" width="150" height="3" fill="#cfc7b8" />
        <rect x="-8" y="118" width="128" height="20" rx="2" fill="#f3efe7" />
        <rect x="-8" y="134" width="128" height="3" fill="#d6cfc1" />
        <path d="M30 118 Q8 104 12 78 Q16 52 34 44 L34 26 Q34 20 40 20 L50 20 Q56 20 56 26 L56 44 Q74 52 78 78 Q82 104 60 118 Z" fill="url(#budvase)" />
        <path d="M22 70 Q24 92 34 108" stroke="#fff" strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
        {["M44 20 Q30 -40 10 -90", "M46 20 Q52 -50 40 -110", "M47 20 Q66 -40 86 -84", "M45 20 Q40 -30 60 -70"].map((d, i) => (
          <path key={i} d={d} stroke="#c8ab7b" strokeWidth="1.8" fill="none" />
        ))}
        {[
          [10, -90],
          [40, -110],
          [86, -84],
          [60, -70],
          [24, -60],
          [74, -54],
        ].map(([x, y], i) => (
          <g key={i}>
            {Array.from({ length: 7 }, (_, k) => (
              <circle key={k} cx={x + Math.cos(k) * 6} cy={y + Math.sin(k * 1.7) * 6} r="2.2" fill="#e8d6b0" />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

export function LowResWarning({ text }: { text: string }) {
  return (
    <div role="alert" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}
