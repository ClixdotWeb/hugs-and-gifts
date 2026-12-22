"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowUp,
  Box,
  CalendarDays,
  ImageIcon,
  LayoutGrid,
  Quote,
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  TriangleAlert,
  Type,
  Wand2,
  X,
} from "lucide-react";
import { deleteProduct, discardPhoto, restoreBuiltIn, saveProduct, signPhotoUpload } from "@/app/admin/actions";
import { StatusPill } from "@/components/admin/bits";
import { viewerLook } from "@/components/editor/model-look";
import { useSampleArt } from "@/components/product/ProductGallery";
import { useArrangedPhotos } from "@/components/product/arranged-photos";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { categories } from "@/data/categories";
import { defaultFinish, hasFinishes } from "@/data/finishes";
import { MODEL_CHOICES, defaultOptions, profileFor, suggestModel } from "@/data/product-profiles";
import { modelReference, sizeFits } from "@/data/model-reference";
import { DESIGN_KINDS, designsFor, possibleDesigns } from "@/data/design-kinds";
import type { DesignKind, MockupKind, Occasion, PhotoSlot, Product, Recipient, SizeOption } from "@/data/types";
import { autoModelOf, threeDOf } from "@/lib/admin/three-d";
import { typeCatalog, typeInfo } from "@/data/type-catalog";
import { likeProduct } from "@/data/start-from";
import { products as builtInProducts } from "@/data/products";
import { cn } from "@/lib/format";

const Viewer3D = dynamic(() => import("@/components/editor/Viewer3D"), {
  ssr: false,
  loading: () => <PreviewNote text="Building the 3D view..." />,
});

type Status = "published" | "draft" | "hidden";

/** the "Something else" choice in the product-type list */
const CUSTOM = "__custom__";

const OCCASIONS: { id: Occasion; label: string }[] = [
  { id: "birthday", label: "Birthday" },
  { id: "anniversary", label: "Anniversary" },
  { id: "wedding", label: "Wedding" },
  { id: "valentines", label: "Valentine's" },
  { id: "mothers-day", label: "Mother's Day" },
  { id: "fathers-day", label: "Father's Day" },
  { id: "housewarming", label: "Housewarming" },
  { id: "baby", label: "New baby" },
  { id: "corporate", label: "Corporate" },
  { id: "festive", label: "Festive" },
  { id: "just-because", label: "Just because" },
];

const RECIPIENTS: { id: Recipient; label: string }[] = [
  { id: "partner", label: "Partner" },
  { id: "parents", label: "Parents" },
  { id: "friend", label: "Friend" },
  { id: "kids", label: "Kids" },
  { id: "family", label: "Family" },
  { id: "colleague", label: "Colleague" },
  { id: "client", label: "Client" },
  { id: "self", label: "Self" },
];

const MOCKUPS: { value: MockupKind; label: string }[] = [
  { value: "frame", label: "Photo frame" },
  { value: "canvas", label: "Canvas" },
  { value: "acrylic", label: "Acrylic" },
  { value: "mug", label: "Mug" },
  { value: "phone", label: "Phone case" },
  { value: "keychain", label: "Keychain" },
  { value: "tshirt", label: "T-shirt" },
  { value: "cushion", label: "Cushion" },
  { value: "card", label: "Card" },
  { value: "album", label: "Album" },
  { value: "lamp", label: "Lamp" },
  { value: "plain", label: "Plain print" },
];


const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);

export interface EditorInit {
  product: Product;
  status: Status;
  isNew: boolean;
  source: "built-in" | "edited" | "new";
  canSave: boolean;
  /** why saving is off (no database yet) */
  saveNote?: string;
  types: string[];
}

/** the add / edit product page: every detail, the 3D effect switch with a live preview, and publishing */
export function ProductEditor({ init }: { init: EditorInit }) {
  const router = useRouter();
  const [p, setP] = useState<Product>(init.product);
  const [status, setStatus] = useState<Status>(init.status);
  const [slugTouched, setSlugTouched] = useState(!init.isNew);
  const [saving, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  // photos uploaded in this visit but not saved yet (deleted again if removed)
  const fresh = useRef(new Set<string>());

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const setPers = (patch: Partial<Product["personalisation"]>) => setP((x) => ({ ...x, personalisation: { ...x.personalisation, ...patch } }));
  const category = categories.find((c) => c.slug === p.category);

  const save = (nextStatus: Status) => {
    setMessage(undefined);
    start(async () => {
      const r = await saveProduct({ product: { ...p, slug: slugTouched ? p.slug : slugify(p.name) }, status: nextStatus, originalSlug: init.isNew ? undefined : init.product.slug });
      if (!r.ok) {
        setMessage({ ok: false, text: r.error });
        return;
      }
      fresh.current.clear();
      setStatus(nextStatus);
      setMessage({ ok: true, text: nextStatus === "published" ? "Saved — it's live in the shop." : nextStatus === "draft" ? "Saved as a draft." : "Saved and hidden from the shop." });
      if (init.isNew) router.replace(`/admin/products/${r.slug}?saved=1`);
      else router.refresh();
    });
  };

  // what's done and what's still needed, for the step ticks, the progress list and the Publish box
  const sizesOk = p.sizes.length > 0 && p.sizes.every((x) => x.label.trim() && x.price > 0 && x.widthIn > 0 && x.heightIn > 0);
  const threeDOn = profileFor(p).views.includes("3d");
  const steps: EditorStep[] = [
    { id: "step-basics", title: "What you're adding", done: !!(p.name.trim() && p.category && p.type.trim()), missing: !p.name.trim() ? "Give the product a name" : !p.type.trim() ? "Say what kind of product it is (e.g. Mug)" : undefined },
    { id: "step-photos", title: "Photos", done: p.images.length > 0, missing: "Add at least one photo" },
    { id: "step-sizes", title: "Sizes & prices", done: sizesOk, missing: "Give every size a name, width, height and price" },
    { id: "step-personal", title: "What customers personalise", optional: true, done: true },
    { id: "step-3d", title: "3D view", optional: true, done: threeDOn },
    { id: "step-desc", title: "Description", optional: true, done: !!p.shortDescription.trim() },
    { id: "step-shop", title: "Where it shows in the shop", optional: true, done: p.occasions.length + p.recipients.length > 0 || !!p.popular || !!p.newIn },
  ];
  const missing = steps.filter((x) => !x.optional && !x.done);
  const [showAddress, setShowAddress] = useState(false);
  const [customType, setCustomType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  // "Keep it here" on the category reminder, for this kind of product and category
  const [keptCategory, setKeptCategory] = useState<string>();
  const usual = typeInfo(p.type);
  const threeD = threeDOf(p);
  const typeOptions = useMemo(
    () => [
      ...typeCatalog().map((t) => ({ value: t.type, label: t.type, badge: t.where })),
      ...init.types.filter((t) => !typeInfo(t)).map((t) => ({ value: t, label: t })),
      { value: CUSTOM, label: "Something else… (type your own)" },
    ],
    [init.types],
  );

  /**
   * Picking a kind of product sets the new product up like the same products already in the shop:
   * category, photo layout and 3D model, and its sizes (with prices left for you) while they're
   * still untouched. A kind the shop doesn't sell yet gets the 3D model that looks most like it.
   */
  const applyType = (t: string, fromList = true) =>
    setP((x) => {
      const info = fromList ? typeInfo(t) : undefined;
      if (!info) {
        const guess = suggestModel({ ...x, type: t });
        return { ...x, type: t, basedOn: undefined, view3d: guess && !autoModelOf({ ...x, type: t }).on ? { enabled: true, model: guess.model, look: guess.look } : x.view3d };
      }
      return likeProduct(x, info.template, info.category, info.subcategory);
    });
  /** "Start from" one of the shop's products: set up exactly like it */
  const startFrom = (tpl: Product) => setP((x) => likeProduct(x, tpl, tpl.category, tpl.subcategory));


  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        {/* ───── 1. what it is ───── */}
        <Card id="step-basics" step={1} done={steps[0].done} title="What are you adding?" subtitle="Pick the kind of product first — everything else is set up to match.">
          {/* the kind of product comes first: it fills in the category, sizes and 3D to match */}
          <div>
            <SelectMenu
              label="Kind of product"
              value={typeOptions.some((o) => o.value === p.type) ? p.type : p.type ? CUSTOM : ""}
              onChange={(v) => (v === CUSTOM ? setCustomType(true) : (setCustomType(false), applyType(v)))}
              options={typeOptions}
              searchable
            />
            {(customType || (p.type && !typeOptions.some((o) => o.value === p.type))) && (
              <input
                className="input mt-2"
                value={p.type}
                autoFocus
                placeholder="Type the kind of product, e.g. Photo Mug"
                aria-label="Your own product type"
                onChange={(e) => applyType(e.target.value, false)}
              />
            )}
            {!p.type && <p className="mt-1.5 text-xs text-muted">Choosing one sets up the category, photo layout, sizes and 3D view like the same products already in your shop.</p>}
          </div>

          {init.source === "new" && <StartFrom p={p} onPick={startFrom} />}

          <Field label="Product name">
            <input
              className="input text-[15px]"
              value={p.name}
              placeholder={`e.g. Personalised ${p.type || "Magic Mug"}`}
              autoFocus={init.isNew}
              onChange={(e) => setP((x) => ({ ...x, name: e.target.value, slug: slugTouched ? x.slug : slugify(e.target.value) }))}
            />
            <span className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
              Web address: <span className="font-semibold text-ink">/product/{p.slug || slugify(p.name) || "…"}</span>
              {init.isNew && (
                <button type="button" onClick={() => setShowAddress((v) => !v)} className="font-semibold text-brand hover:underline">
                  {showAddress ? "Done" : "Change"}
                </button>
              )}
            </span>
            {showAddress && init.isNew && (
              <div className="mt-2 flex items-center overflow-hidden rounded-xl border border-line bg-surface/60 text-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                <span className="pl-3.5 text-muted">/product/</span>
                <input
                  className="min-w-0 flex-1 bg-transparent py-2.5 pr-3.5 outline-none"
                  value={p.slug}
                  aria-label="Web address"
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value));
                  }}
                />
              </div>
            )}
          </Field>

          {/* where it shows: one line, opened only to change it */}
          <div className="rounded-2xl ring-1 ring-line">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <span className="text-muted">Shows in</span>
              <b className="text-ink">
                {category?.name ?? "—"}
                {category?.subcategories.find((x) => x.slug === p.subcategory) && <span className="font-normal text-muted"> › {category.subcategories.find((x) => x.slug === p.subcategory)!.name}</span>}
              </b>
              <button type="button" onClick={() => setShowCategory((v) => !v)} aria-expanded={showCategory} className="ml-auto font-semibold text-brand hover:underline">
                {showCategory ? "Done" : "Change"}
              </button>
            </div>
            {showCategory && (
              <div className="grid gap-4 border-t border-line p-4 sm:grid-cols-2">
                <Field label="">
                  <SelectMenu
                    label="Category"
                    value={p.category}
                    onChange={(v) => setP((x) => ({ ...x, category: v, subcategory: categories.find((c) => c.slug === v)?.subcategories[0]?.slug ?? "" }))}
                    options={categories.filter((c) => c.kind === "category").map((c) => ({ value: c.slug, label: c.name }))}
                  />
                </Field>
                <Field label="">
                  <SelectMenu
                    label="Sub-category"
                    value={p.subcategory}
                    onChange={(v) => set("subcategory", v)}
                    options={(category?.subcategories ?? []).map((s) => ({ value: s.slug, label: s.name }))}
                  />
                </Field>
              </div>
            )}
            {/* a gentle reminder when the category doesn't suit the kind of product */}
            {usual && usual.category !== p.category && keptCategory !== `${p.type}|${p.category}` && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  {p.type} products usually go in <b>{usual.where}</b>. Customers looking there won&apos;t find this one.
                </span>
                <button type="button" onClick={() => setP((x) => ({ ...x, category: usual.category, subcategory: usual.subcategory }))} className="rounded-xl bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-800">
                  Move it there
                </button>
                <button type="button" onClick={() => setKeptCategory(`${p.type}|${p.category}`)} className="font-semibold hover:underline">
                  Keep it here
                </button>
              </div>
            )}
          </div>

          {threeD.on && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-sm text-ink">
              <Box className="size-4 text-brand" aria-hidden="true" />
              3D preview: <b>{threeD.label}</b>
              <button type="button" onClick={() => document.getElementById("product-preview")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="font-semibold text-brand hover:underline">
                See it
              </button>
            </p>
          )}
        </Card>

        {/* ───── 2. photos ───── */}
        <PhotosCard
          images={p.images}
          slug={p.slug || slugify(p.name)}
          canUpload={init.canSave}
          onChange={(v) => set("images", v)}
          onUploaded={(u) => {
            fresh.current.add(u);
            setP((x) => ({ ...x, images: [...x.images, u] }));
          }}
          onRemove={(u) => {
            if (fresh.current.has(u)) {
              fresh.current.delete(u);
              void discardPhoto(u);
            }
          }}
        />

        {/* ───── 3. sizes & prices ───── */}
        <SizesCard p={p} setP={setP} done={sizesOk} />

        {/* ───── 4. personalisation ───── */}
        <Card id="step-personal" step={4} optional done title="What customers personalise" subtitle="Already set up from the kind of product. Change anything that's different about yours.">
          <DesignKindsPicker p={p} onChange={(designs) => setPers({ designs })} />
          <LayoutPicker slots={p.personalisation.photoSlots} onChange={(photoSlots) => setPers({ photoSlots })} wall={hasFinishes(p) || p.category === "wall-photo-frames"} />
          <CustomerChoices p={p} onChange={(v) => set("disabledOptions", v.length ? v : undefined)} />
          <Toggle
            on={p.personalisation.allowText}
            onChange={(v) => setPers({ allowText: v })}
            Icon={Type}
            title="Customers can add text"
            text="A name, date or message on the design."
          />
          <Field label="" hint="The shape drawn round their design in the live preview while they personalise it.">
            <SelectMenu label="Preview shape" value={p.personalisation.mockup} onChange={(v) => setPers({ mockup: v as MockupKind })} options={MOCKUPS} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Most one customer can order">
              <Stepper value={p.maxQuantity} min={1} max={500} onChange={(n) => set("maxQuantity", n)} />
            </Field>
            <Field label="Days you need to make it">
              <Stepper value={p.dispatchDays} min={0} max={30} onChange={(n) => set("dispatchDays", n)} suffix={(n) => (n === 1 ? "day" : "days")} />
            </Field>
          </div>
        </Card>

        {/* ───── 5. 3D ───── */}
        <ThreeDCard p={p} onChange={(v) => set("view3d", v)} />

        {/* ───── 6. description ───── */}
        <Card id="step-desc" step={6} optional done={steps[5].done} title="Description" subtitle="Shown on the product page. A short line is enough to start.">
          <Field label="Short description" hint="One line under the name.">
            <input className="input" value={p.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} placeholder="e.g. Reveals your photo when filled with a hot drink" />
          </Field>
          <Field label="Full description">
            <textarea className="input min-h-28 leading-relaxed" value={p.description} onChange={(e) => set("description", e.target.value)} placeholder="Material, size, care and anything customers ask about." />
          </Field>
          <ListField label="Highlights" hint="Short points shown with a tick." items={p.highlights} onChange={(v) => set("highlights", v)} placeholder="e.g. Dishwasher safe" />
        </Card>

        {/* ───── 7. where it shows ───── */}
        <Card id="step-shop" step={7} optional done={steps[6].done} title="Where it shows in the shop" subtitle="The occasions and people it's a gift for, so customers find it when they shop that way.">
          <ChipField label="Occasions" options={OCCASIONS} value={p.occasions} onChange={(v) => set("occasions", v)} />
          <ChipField label="Great for" options={RECIPIENTS} value={p.recipients} onChange={(v) => set("recipients", v)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Toggle on={!!p.popular} onChange={(v) => set("popular", v)} Icon={Star} title="Bestseller" text="Shown in Popular and marked as a bestseller." />
            <Toggle on={!!p.newIn} onChange={(v) => set("newIn", v)} Icon={Sparkles} title="New in" text="Shown on the New In page." />
          </div>
        </Card>
      </div>

      {/* ───── preview + publish ───── */}
      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <StepList steps={steps} />
        <PreviewCard p={p} />
        <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-brand-900">Publish</h2>
            <StatusPill status={status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {status === "published" ? "Customers can see and buy this product." : status === "draft" ? "Only you can see this draft." : "Hidden from the shop."}
          </p>
          {message && (
            <p role="status" className={cn("mt-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold", message.ok ? "bg-[#E7F6F1] text-[#11795C]" : "bg-red-50 text-red-700")}>
              {message.text}
            </p>
          )}
          {!init.canSave && <p className="mt-3 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">{init.saveNote}</p>}
          {missing.length > 0 && (
            <div className="mt-3 rounded-2xl bg-surface/70 px-3.5 py-3 text-sm">
              <p className="font-semibold text-ink">Before you can publish:</p>
              <ul className="mt-1.5 space-y-1">
                {missing.map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={() => document.getElementById(x.id)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="text-left text-brand hover:underline">
                      → {x.missing}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 grid gap-2">
            <button type="button" disabled={saving || !init.canSave || missing.length > 0} onClick={() => save("published")} className="btn-primary w-full py-3 text-[15px]">
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
              {status === "published" ? "Save changes" : "Publish to the shop"}
            </button>
            <button type="button" disabled={saving || !init.canSave} onClick={() => save("draft")} className="btn-outline w-full">
              {status === "draft" ? "Save draft" : "Save as a draft (not in the shop)"}
            </button>
            {status !== "hidden" && !init.isNew && (
              <button type="button" disabled={saving || !init.canSave} onClick={() => save("hidden")} className="text-sm font-semibold text-muted hover:text-ink">
                Hide it from the shop
              </button>
            )}
          </div>
          {!init.isNew && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
              {status === "published" && (
                <Link href={`/product/${init.product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
                  <ExternalLink className="size-4" aria-hidden="true" /> View in shop
                </Link>
              )}
              {init.canSave && init.source === "edited" && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 font-semibold text-muted hover:text-ink"
                  onClick={() =>
                    start(async () => {
                      const r = await restoreBuiltIn(init.product.slug);
                      if (r.ok) window.location.reload();
                      else setMessage({ ok: false, text: r.error });
                    })
                  }
                >
                  <RotateCcw className="size-4" aria-hidden="true" /> Undo all dashboard changes
                </button>
              )}
              {init.canSave && init.source === "new" && (
                <button type="button" className="inline-flex items-center gap-1.5 font-semibold text-red-600 hover:text-red-700" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="size-4" aria-hidden="true" /> Delete product
                </button>
              )}
            </div>
          )}
        </section>
      </aside>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="del-title">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Cancel" onClick={() => setConfirmDelete(false)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <h2 id="del-title" className="font-heading text-xl font-bold text-brand-900">
              Delete this product?
            </h2>
            <p className="mt-2 text-[15px] text-muted">{p.name} and its photos will be deleted for good, from the shop and from Cloudinary.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-outline" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn bg-red-600 text-white hover:bg-red-700"
                onClick={() =>
                  start(async () => {
                    const r = await deleteProduct(init.product.slug);
                    if (r.ok) router.replace("/admin/products");
                    else {
                      setConfirmDelete(false);
                      setMessage({ ok: false, text: r.error });
                    }
                  })
                }
              >
                <Trash2 className="size-4" aria-hidden="true" /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── photo layouts ───────────── */

const G = 0.025;
/** the photo layouts a product can start with, as photo spaces (0–1 of the print) */
const LAYOUTS: { id: string; label: string; slots: PhotoSlot[] }[] = [
  { id: "text", label: "Name or text only", slots: [] },
  { id: "1", label: "One photo", slots: [{ x: 0, y: 0, w: 1, h: 1 }] },
  { id: "2", label: "2 side by side", slots: [0, 1].map((c) => ({ x: c / 2 + G / 2, y: G / 2, w: 1 / 2 - G, h: 1 - G })) },
  {
    id: "3",
    label: "1 big + 2 small",
    slots: [
      { x: G / 2, y: G / 2, w: 0.62 - G, h: 1 - G },
      { x: 0.62 + G / 2, y: G / 2, w: 0.38 - G, h: 0.5 - G },
      { x: 0.62 + G / 2, y: 0.5 + G / 2, w: 0.38 - G, h: 0.5 - G },
    ],
  },
  { id: "4", label: "Collage of 4", slots: gridOf(2, 2) },
  { id: "6", label: "Collage of 6", slots: gridOf(3, 2) },
  { id: "9", label: "Collage of 9", slots: gridOf(3, 3) },
  { id: "12", label: "Collage of 12", slots: gridOf(4, 3) },
];

function gridOf(cols: number, rows: number): PhotoSlot[] {
  return Array.from({ length: cols * rows }, (_, i) => ({ x: (i % cols) / cols + G / 2, y: Math.floor(i / cols) / rows + G / 2, w: 1 / cols - G, h: 1 / rows - G }));
}

/** the layout a set of photo spaces matches (by count; 3 is the big + 2 small one) */
const layoutOf = (slots: PhotoSlot[]) => LAYOUTS.find((l) => l.slots.length === slots.length);

/** the photo layout as little pictures: single photo, collages, or a name-only product */
function LayoutPicker({ slots, onChange, wall }: { slots: PhotoSlot[]; onChange: (s: PhotoSlot[]) => void; wall: boolean }) {
  const current = layoutOf(slots);
  return (
    <div>
      <span className="mb-1 block text-sm font-semibold text-ink">Starting photo layout</span>
      <span className="mb-2 block text-xs text-muted">
        How many photos the customer adds, and how they sit.{wall ? " On frames and wall prints customers can still switch to another layout while they design." : ""}
      </span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LAYOUTS.map((l) => {
          const on = current?.id === l.id;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(l.slots.map((x) => ({ ...x })))}
              className={cn("flex flex-col items-center gap-2 rounded-2xl p-3 text-center ring-1 transition-colors", on ? "bg-brand-50 ring-2 ring-brand" : "bg-white ring-line hover:bg-surface/60")}
            >
              <svg viewBox="0 0 40 30" className="h-12 w-16" aria-hidden="true">
                <rect x="0.5" y="0.5" width="39" height="29" rx="2.5" className={on ? "fill-white stroke-brand" : "fill-surface stroke-line"} strokeWidth="1" />
                {l.slots.length === 0 ? (
                  <>
                    <rect x="8" y="11" width="24" height="3" rx="1.5" className={on ? "fill-brand" : "fill-muted/50"} />
                    <rect x="12" y="17" width="16" height="2.5" rx="1.25" className={on ? "fill-brand/60" : "fill-muted/30"} />
                  </>
                ) : (
                  l.slots.map((s, i) => <rect key={i} x={2 + s.x * 36} y={2 + s.y * 26} width={s.w * 36} height={s.h * 26} rx="1.2" className={on ? "fill-brand/70" : "fill-muted/35"} />)
                )}
              </svg>
              <span className={cn("text-xs font-semibold", on ? "text-brand" : "text-ink")}>{l.label}</span>
            </button>
          );
        })}
      </div>
      {!current && <p className="mt-2 text-xs text-muted">This product has its own layout of {slots.length} photos. Pick one above to change it.</p>}
    </div>
  );
}

/* ───────────── what customers can make ───────────── */

const KIND_ICONS: Record<DesignKind, typeof Box> = { photo: ImageIcon, collage: LayoutGrid, calendar: CalendarDays, message: Quote };

/**
 * The same four choices as the Story Panel mug (photo, collage, calendar, message) for any product:
 * the shop ticks the ones it offers and picks the one the designer opens on.
 */
function DesignKindsPicker({ p, onChange }: { p: Product; onChange: (d: DesignKind[] | undefined) => void }) {
  const pr = useMemo(() => profileFor(p), [p]);
  const possible = useMemo(() => possibleDesigns(p), [p]);
  const offered = useMemo(() => designsFor(p), [p]);
  // the 3-panel mug already has all four on every panel; name-only products have their own name designer
  if (pr.panels || !possible.length) return null;
  const first = offered[0];
  const toggle = (k: DesignKind) => {
    const on = offered.includes(k);
    if (on && offered.length === 1) return; // at least one
    const next = on ? offered.filter((x) => x !== k) : [...offered, k];
    onChange(next);
  };
  const makeFirst = (k: DesignKind) => onChange([k, ...offered.filter((x) => x !== k)]);
  return (
    <div>
      <span className="mb-1 block text-sm font-semibold text-ink">What customers can make</span>
      <span className="mb-2 block text-xs text-muted">Like the Story Panel mug: tick everything customers may choose. They switch between them at the bottom of the designer.</span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DESIGN_KINDS.map((k) => {
          const can = possible.includes(k.id);
          const on = can && offered.includes(k.id);
          const Icon = KIND_ICONS[k.id];
          return (
            <button
              key={k.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={!can}
              onClick={() => toggle(k.id)}
              title={can ? undefined : "This product has no room for a printed calendar"}
              className={cn(
                "relative flex flex-col items-start gap-1 rounded-2xl p-3 text-left ring-1 transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                on ? "bg-brand-50 ring-2 ring-brand" : "bg-white ring-line hover:bg-surface/60",
              )}
            >
              <span className={cn("absolute right-2.5 top-2.5 flex size-5 items-center justify-center rounded-md ring-1", on ? "bg-brand text-white ring-brand" : "bg-white ring-line")}>
                {on && <Check className="size-3.5" aria-hidden="true" />}
              </span>
              <Icon className={cn("size-5", on ? "text-brand" : "text-muted")} aria-hidden="true" />
              <span className={cn("text-sm font-bold", on ? "text-brand-900" : "text-ink")}>{k.label}</span>
              <span className="text-xs leading-snug text-muted">{can ? k.text : "Not on this product"}</span>
            </button>
          );
        })}
      </div>
      {offered.length > 1 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted">The designer opens on</span>
          <div className="flex rounded-lg border border-line">
            {DESIGN_KINDS.map((x) => x.id)
              .filter((k) => offered.includes(k))
              .map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={first === k}
                onClick={() => makeFirst(k)}
                className={cn(
                  "px-3 py-1 text-xs font-semibold transition-colors first:rounded-l-lg last:rounded-r-lg",
                  first === k ? "bg-brand-100 text-brand-900 ring-1 ring-inset ring-brand-300" : "text-ink hover:bg-surface",
                )}
              >
                {DESIGN_KINDS.find((x) => x.id === k)!.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── start from / choices ───────────── */

/** what a product offers, in a few words (for the "Start from" cards) */
function offerOf(tpl: Product) {
  const pr = profileFor(tpl);
  const bits: string[] = [];
  if (pr.panels) bits.push("3 designable panels");
  const photos = tpl.personalisation.photoSlots.length;
  bits.push(photos === 0 ? "Name or text only" : photos === 1 ? "1 photo" : `${photos} photos`);
  for (const g of pr.options.slice(0, 2)) bits.push(`${g.choices.length} ${g.label.toLowerCase()}`);
  const td = threeDOf(tpl);
  if (td.on) bits.push(`3D: ${td.label}`);
  return bits;
}

/**
 * The shop's products of the chosen kind, as cards: pick one and the new product works exactly like
 * it — its designer (e.g. the 3-panel mug's), its choices, sizes and 3D.
 */
function StartFrom({ p, onPick }: { p: Product; onPick: (tpl: Product) => void }) {
  const list = useMemo(() => builtInProducts.filter((x) => x.type.toLowerCase() === p.type.trim().toLowerCase()), [p.type]);
  if (list.length < 2) return null;
  return (
    <div>
      <span className="mb-1 block text-sm font-bold">Start from</span>
      <span className="mb-2 block text-xs text-muted">Your shop has {list.length} kinds of {p.type.toLowerCase()}. Pick the one yours is like — it gets the same designer, choices and 3D.</span>
      <div className="grid gap-2 sm:grid-cols-2">
        {list.map((tpl) => {
          const on = p.basedOn === tpl.slug;
          return (
            <button
              key={tpl.slug}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(tpl)}
              className={cn("flex items-center gap-3 rounded-2xl p-2.5 text-left ring-1 transition-colors", on ? "bg-brand-50 ring-2 ring-brand" : "bg-white ring-line hover:bg-surface/60")}
            >
              <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface">
                {tpl.images[0] && <Image src={tpl.images[0]} alt="" fill sizes="64px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  {tpl.name}
                  {on && <Check className="size-4 shrink-0 text-brand" aria-hidden="true" />}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">{offerOf(tpl).join(" · ")}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** the choices customers make on this product (colours, finishes…), each one can be switched off */
function CustomerChoices({ p, onChange }: { p: Product; onChange: (off: string[]) => void }) {
  const pr = useMemo(() => profileFor({ ...p, disabledOptions: undefined }), [p]);
  const off = p.disabledOptions ?? [];
  if (!pr.options.length && !pr.panels) return null;
  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold text-ink">Choices customers make</span>
      {pr.panels && (
        <p className="rounded-2xl bg-brand-50 px-3.5 py-2.5 text-sm text-ink">
          <b>Its own designer:</b> three panels round the mug, each one a photo, collage, calendar or message.
        </p>
      )}
      {pr.options.map((g) => {
        const on = !off.includes(g.id);
        return (
          <div key={g.id} className={cn("rounded-2xl p-3.5 ring-1", on ? "bg-white ring-line" : "bg-surface/60 ring-line")}>
            <div className="flex items-center justify-between gap-3">
              <span className={cn("text-sm font-semibold", on ? "text-ink" : "text-muted")}>{g.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`Offer ${g.label}`}
                onClick={() => onChange(on ? [...off, g.id] : off.filter((x) => x !== g.id))}
                className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line")}
              >
                <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
              </button>
            </div>
            {on && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {g.choices.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-ink">
                    {c.hex && <span className="size-3 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />}
                    {c.label}
                    {c.priceDelta ? <span className="text-muted">+₹{c.priceDelta}</span> : null}
                  </span>
                ))}
              </div>
            )}
            {!on && <p className="mt-1 text-xs text-muted">Not offered — customers get the standard one.</p>}
          </div>
        );
      })}
    </div>
  );
}

/* ───────────── 3D ───────────── */

function ThreeDCard({ p, onChange }: { p: Product; onChange: (v: Product["view3d"]) => void }) {
  const auto = useMemo(() => autoModelOf(p), [p]);
  const on = p.view3d ? p.view3d.enabled : auto.on;
  // switching on a product with no automatic model starts from the model that looks most like it
  const suggestion = useMemo(() => suggestModel(p), [p]);
  const guess =
    (suggestion && (MODEL_CHOICES.find((m) => m.id === suggestion.model && (m.look ?? "") === (suggestion.look ?? "")) ?? MODEL_CHOICES.find((m) => m.id === suggestion.model))) ??
    MODEL_CHOICES.find((m) => m.id === ({ mug: "mug", phone: "phone", keychain: "keychain", canvas: "canvas", acrylic: "acrylic" } as Record<string, string>)[p.personalisation.mockup]) ??
    MODEL_CHOICES.find((m) => m.id === "frame")!;
  const nameOnly = p.personalisation.photoSlots.length === 0;
  const turnOn = () => onChange(auto.on ? undefined : { enabled: true, model: guess.id, look: guess.look });
  const chosen = p.view3d?.model ? `${p.view3d.model}|${p.view3d.look ?? ""}` : "auto";
  const pick = (id: string) => {
    if (id === "auto") turnOn();
    else {
      const [model, look] = id.split("|");
      onChange({ enabled: true, model, look: look || undefined });
    }
  };

  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const current = chosen === "auto" ? undefined : MODEL_CHOICES.find((m) => `${m.id}|${m.look ?? ""}` === chosen);
  const currentLabel = chosen === "auto" ? auto.label : (current?.label ?? guess.label);
  const recommendedId = auto.on ? "auto" : `${guess.id}|${guess.look ?? ""}`;
  const isRecommended = chosen === recommendedId;

  if (nameOnly)
    return (
      <Card id="step-3d" step={5} optional done={false} title="3D view" subtitle="This product has no customer photo (only a name or text), so customers see a live preview of their text instead of a 3D model." >
        <span className="sr-only">No 3D for name-only products</span>
      </Card>
    );

  const term = q.trim().toLowerCase();
  const groups = MODEL_GROUPS.map((g) => ({ ...g, items: MODEL_CHOICES.filter((m) => g.models.includes(m.id) && (!term || m.label.toLowerCase().includes(term))) })).filter((g) => g.items.length);

  return (
    <Card id="step-3d" step={5} optional done={on} title="3D view" subtitle="Let customers turn the product around, with their own photo on it. You can see it in the preview on the right.">
      {/* the switch */}
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => (on ? onChange({ enabled: false }) : turnOn())}
        className={cn("flex w-full items-center gap-4 rounded-2xl p-4 text-left ring-1 transition-colors", on ? "bg-brand-50 ring-brand/30" : "bg-white ring-line hover:bg-surface/60")}
      >
        <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", on ? "bg-brand text-white" : "bg-brand-50 text-brand")}>
          <Box className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{on ? "3D view is on" : "3D view is off"}</span>
          <span className="block text-sm text-muted">{on ? "Customers can turn it with their finger or mouse." : "Customers see your photos only. Switch on to add a 3D view."}</span>
        </span>
        <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line")}>
          <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} />
        </span>
      </button>

      {on && (
        <>
          {/* the model in use, and a way to choose another */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface/60 px-4 py-3">
            <Wand2 className="size-5 shrink-0 text-brand" aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm">
              Shown as: <b className="text-ink">{currentLabel}</b>
              {isRecommended && <span className="ml-2 rounded-full bg-[#E7F6F1] px-2 py-0.5 text-xs font-bold text-[#11795C]">Recommended</span>}
            </p>
            {!isRecommended && (
              <button type="button" onClick={() => pick(recommendedId)} className="text-sm font-semibold text-muted hover:text-ink">
                Use recommended
              </button>
            )}
            <button type="button" onClick={() => setPicking((v) => !v)} aria-expanded={picking} className="btn-outline px-4 py-2 text-sm">
              {picking ? "Close" : "Choose a different model"}
            </button>
          </div>

          {picking && (
            <div className="space-y-4 rounded-2xl p-1">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search models — mug, frame, cushion…" aria-label="Search 3D models" className="input" autoFocus />
              {groups.map((g) => (
                <div key={g.title}>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{g.title}</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {g.items.map((m) => {
                      const id = `${m.id}|${m.look ?? ""}`;
                      return (
                        <ModelTile
                          key={id}
                          active={chosen === id || (chosen === "auto" && auto.label === m.label)}
                          onClick={() => {
                            pick(id);
                            setPicking(false);
                            setQ("");
                          }}
                          title={m.label}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              {!groups.length && <p className="text-sm text-muted">No model matches “{q}”.</p>}
            </div>
          )}
        </>
      )}
    </Card>
  );
}

/** the 3D models, grouped like the shop, so the list is easy to scan */
const MODEL_GROUPS: { title: string; models: string[] }[] = [
  { title: "Mugs & bottles", models: ["mug", "bottle"] },
  { title: "Wall & frames", models: ["frame", "acrylic", "canvas", "calendar", "clock", "gallery", "nameplate"] },
  { title: "Desk & home", models: ["desk-calendar", "board", "woodblock", "easel", "lamp", "penstand", "cushion", "coaster", "fabric", "ornament"] },
  { title: "Phone & accessories", models: ["phone", "wallet", "keychain", "magnet", "tag", "box", "mousepad"] },
  { title: "Paper, books & clothing", models: ["nameslip", "book", "paper", "puzzle", "tshirt"] },
];

function ModelTile({ active, onClick, title, text, Icon = Box, highlight }: { active: boolean; onClick: () => void; title: string; text?: string; Icon?: typeof Box; highlight?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative flex min-h-[4.5rem] flex-col items-start justify-center gap-1 rounded-2xl px-3.5 py-3 text-left ring-1 transition-all",
        active ? "bg-brand-50 ring-2 ring-brand" : "bg-white ring-line hover:bg-surface/60 hover:ring-brand/40",
        highlight && !active && "bg-surface/50",
      )}
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon className={cn("size-4", active ? "text-brand" : "text-muted")} aria-hidden="true" />
        {title}
      </span>
      {text && <span className="text-xs text-muted">{text}</span>}
      {active && (
        <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-brand text-white">
          <Check className="size-3" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}

function PreviewCard({ p }: { p: Product }) {
  const profile = useMemo(() => profileFor(p), [p]);
  const has3d = profile.views.includes("3d") && (!!profile.model3d || hasFinishes(p));
  const own = p.sizes[0];
  // when the product's size doesn't suit the chosen model yet (a new product, or a square size on a
  // mug), preview it at the size, photo layout and sample text of a real product with that model
  const ref = useMemo(() => modelReference(profile.model3d, profile.look), [profile.model3d, profile.look]);
  const fits = !ref || (!!own && sizeFits(ref, own.widthIn, own.heightIn) && (profile.model3d !== "phone" || own.id === ref.phone || !ref.phone));
  const size = fits ? own : { ...(own ?? { id: "", label: "", price: 0 }), id: ref!.phone ?? own?.id ?? "", widthIn: ref!.w, heightIn: ref!.h };
  const slots = fits || !ref?.slots ? p.personalisation.photoSlots : ref.slots;
  const template = useMemo(() => (profile.startTexts ? { background: profile.startBackground, decor: profile.startDecor, texts: profile.startTexts } : fits ? undefined : ref?.template), [profile, fits, ref]);
  const ok = has3d && !!size && size.widthIn > 0 && size.heightIn > 0;
  const sample = useSampleArt(ok, (profile.startPhotos ?? 1) >= 2, ok ? size.widthIn / size.heightIn : 1, slots, template);
  // your main product photo goes on the model as soon as there is one; the sample photos stay one click away
  const mine = p.images[0];
  const [useSample, setUseSample] = useState(false);
  const showMine = !!mine && !useSample;
  // your photos arranged in the chosen layout (2 side by side, collages…), so the preview changes with it
  const arranged = useArrangedPhotos(showMine && ok && slots.length > 1 ? p.images : [], slots, ok ? size.widthIn / size.heightIn : 1);
  const art = showMine ? (slots.length > 1 ? arranged : mine) : sample;
  const key = `${profile.model3d}-${profile.look}-${size?.widthIn}-${size?.heightIn}-${slots.length}-${showMine ? (arranged ?? mine) : "sample"}`;

  return (
    <section id="product-preview" className="scroll-mt-6 overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <div className="relative aspect-square bg-surface">
        {!has3d ? (
          p.images[0] ? (
            <Image src={p.images[0]} alt="" fill sizes="400px" className="object-cover" />
          ) : (
            <PreviewNote text="Turn on 3D or add a photo to see a preview." />
          )
        ) : !ok ? (
          <PreviewNote text="Add a size with its width and height to see it in 3D." />
        ) : art ? (
          <Viewer3D
            key={key}
            art={art}
            {...viewerLook(profile, defaultOptions(profile), hasFinishes(p) ? defaultFinish(p.personalisation.mockup) : undefined)}
            slots={slots}
            phone={profile.model3d === "phone" ? size.id : undefined}
            sides={profile.startPhotos ?? 1}
            sideButtons={false}
            w={size.widthIn}
            h={size.heightIn}
          />
        ) : (
          <PreviewNote text="Building the 3D view..." />
        )}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-900 shadow-soft ring-1 ring-line">
          {has3d ? "Live 3D preview · drag to turn" : "Main photo"}
        </span>
        {has3d && ok && mine && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 rounded-full bg-white/90 p-1 text-xs font-semibold shadow-soft ring-1 ring-line" role="group" aria-label="Photo on the model">
            {[
              { on: showMine, label: p.images.length > 1 && slots.length > 1 ? "Your photos" : "Your photo", sample: false },
              { on: !showMine, label: "Sample photos", sample: true },
            ].map((b) => (
              <button key={b.label} type="button" aria-pressed={b.on} onClick={() => setUseSample(b.sample)} className={cn("whitespace-nowrap rounded-full px-3 py-1 transition-colors", b.on ? "bg-brand text-white" : "text-ink hover:bg-surface")}>
                {b.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="px-5 py-4">
        <p className="truncate font-heading font-bold text-brand-900">{p.name || "Untitled product"}</p>
        <p className="text-sm text-muted">
          {!has3d ? "3D is off for this product." : showMine ? (slots.length > 1 ? `Your photos arranged in the ${slots.length}-photo layout. Customers will see their own photos here.` : "Your main photo on the model. Customers will see their own photos here.") : mine ? "Shown with sample photos, as a customer's design would look." : "Shown with sample photos. Add a photo above to see it on the model."}
        </p>
      </div>
    </section>
  );
}

function PreviewNote({ text }: { text: string }) {
  return (
    <div className="flex size-full items-center justify-center p-8 text-center">
      <p className="text-sm text-muted">{text}</p>
    </div>
  );
}

/* ───────────── photos ───────────── */

function PhotosCard({
  images,
  slug,
  canUpload,
  onChange,
  onUploaded,
  onRemove,
}: {
  images: string[];
  slug: string;
  canUpload: boolean;
  onChange: (v: string[]) => void;
  onUploaded: (url: string) => void;
  onRemove: (url: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string>();
  const [drag, setDrag] = useState(false);

  const upload = async (files: FileList | File[]) => {
    setError(undefined);
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setUploading((n) => n + list.length);
    for (const file of list) {
      try {
        const sig = await signPhotoUpload(slug || "new");
        const form = new FormData();
        form.append("file", file);
        form.append("api_key", sig.apiKey);
        form.append("signature", sig.signature);
        form.append("timestamp", sig.timestamp);
        form.append("folder", sig.folder);
        form.append("allowed_formats", sig.allowed_formats);
        const res = await fetch(sig.uploadUrl, { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error?.message ?? "Upload failed");
        onUploaded(data.secure_url);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };

  const move = (i: number, d: number) => {
    const next = [...images];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <Card id="step-photos" step={2} done={images.length > 0} title="Photos" subtitle="Clear, bright photos of the product. The first one is shown in the shop — use the arrows to reorder.">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((src, i) => (
          <figure key={src} className="group relative aspect-square overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
            <Image src={src} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
            {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-brand-900 px-2 py-0.5 text-[11px] font-bold text-white">Main</span>}
            <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <span className="flex gap-1">
                <MiniButton label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)} Icon={ArrowUp} />
                <MiniButton label="Move later" disabled={i === images.length - 1} onClick={() => move(i, 1)} Icon={ArrowDown} />
              </span>
              <MiniButton
                label="Remove photo"
                danger
                onClick={() => {
                  onRemove(src);
                  onChange(images.filter((x) => x !== src));
                }}
                Icon={X}
              />
            </div>
          </figure>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <div key={`u${i}`} className="flex aspect-square items-center justify-center rounded-2xl bg-surface ring-1 ring-line">
            <Loader2 className="size-6 animate-spin text-brand" aria-label="Uploading" />
          </div>
        ))}
        <button
          type="button"
          disabled={!canUpload}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            if (canUpload) void upload(e.dataTransfer.files);
          }}
          className={cn(
            "flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            drag ? "border-brand bg-brand-50" : "border-line hover:border-brand/50 hover:bg-surface/60",
          )}
        >
          <ImagePlus className="size-7 text-brand" aria-hidden="true" />
          <span className="text-sm font-semibold text-ink">Add photos</span>
          <span className="text-xs text-muted">or drop them here</span>
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void upload(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="rounded-2xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
    </Card>
  );
}

function MiniButton({ label, onClick, Icon, disabled, danger }: { label: string; onClick: () => void; Icon: typeof X; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("flex size-8 items-center justify-center rounded-full bg-white/95 shadow-soft ring-1 ring-line disabled:opacity-40", danger ? "text-red-600 hover:bg-red-50" : "text-ink hover:bg-surface")}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

/* ───────────── sizes ───────────── */

function SizesCard({ p, setP, done }: { p: Product; setP: React.Dispatch<React.SetStateAction<Product>>; done: boolean }) {
  const setSize = (i: number, patch: Partial<SizeOption>) => setP((x) => ({ ...x, sizes: x.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const num = (v: string) => (v === "" ? 0 : Number(v));
  return (
    <Card id="step-sizes" step={3} done={done} title="Sizes & prices" subtitle="Each size customers can choose. Width and height are the area your print covers, in inches.">
      <div className="space-y-3">
        {p.sizes.map((s, i) => (
          <div key={i} className="grid grid-cols-2 gap-3 rounded-2xl bg-surface/60 p-3 sm:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))_auto] sm:items-end">
            <Field label="Size name" small className="col-span-2 sm:col-span-1">
              <input className="input" value={s.label} placeholder="e.g. 8 x 10 in" onChange={(e) => setSize(i, { label: e.target.value })} />
            </Field>
            <Field label="Width (in)" small>
              <input className="input tabular-nums" type="number" min={0} step="0.1" value={s.widthIn || ""} onChange={(e) => setSize(i, { widthIn: num(e.target.value) })} />
            </Field>
            <Field label="Height (in)" small>
              <input className="input tabular-nums" type="number" min={0} step="0.1" value={s.heightIn || ""} onChange={(e) => setSize(i, { heightIn: num(e.target.value) })} />
            </Field>
            <Field label="Price ₹" small>
              <input className="input tabular-nums" type="number" min={0} value={s.price || ""} onChange={(e) => setSize(i, { price: num(e.target.value) })} />
            </Field>
            <Field label="Old price ₹" small>
              <input className="input tabular-nums" type="number" min={0} placeholder="optional" value={s.mrp || ""} onChange={(e) => setSize(i, { mrp: e.target.value === "" ? undefined : num(e.target.value) })} />
            </Field>
            <button
              type="button"
              disabled={p.sizes.length === 1}
              aria-label={`Remove ${s.label || "this size"}`}
              onClick={() => setP((x) => ({ ...x, sizes: x.sizes.filter((_, j) => j !== i) }))}
              className="flex size-10 items-center justify-center self-end rounded-xl text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => setP((x) => ({ ...x, sizes: [...x.sizes, { id: "", label: "", widthIn: x.sizes.at(-1)?.widthIn ?? 0, heightIn: x.sizes.at(-1)?.heightIn ?? 0, price: 0 }] }))}
      >
        <Plus className="size-4" aria-hidden="true" /> Add a size
      </button>
      <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
        <Field label="">
          <SelectMenu
            label="Sold as"
            value={p.unit}
            onChange={(v) => setP((x) => ({ ...x, unit: v as Product["unit"], packSize: v === "Each Pack" ? x.packSize ?? 2 : undefined }))}
            options={[
              { value: "Each", label: "Single item" },
              { value: "Each Pack", label: "A pack of several" },
            ]}
          />
        </Field>
        {p.unit === "Each Pack" && (
          <Field label="Items in a pack">
            <Stepper value={p.packSize ?? 2} min={2} max={500} onChange={(n) => setP((x) => ({ ...x, packSize: n }))} />
          </Field>
        )}
      </div>
    </Card>
  );
}

/* ───────────── small building blocks ───────────── */

function Card({ title, subtitle, children, id, step, optional, done }: { title: string; subtitle?: string; children: React.ReactNode; id?: string; step?: number; optional?: boolean; done?: boolean }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-4 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div className="flex items-start gap-3">
        {step !== undefined && (
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold", done ? "bg-[#11795C] text-white" : "bg-brand-50 text-brand")} aria-hidden="true">
            {done ? <Check className="size-4" /> : step}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-bold text-brand-900">
            {title}
            {step !== undefined && <span className={cn("rounded-full px-2 py-0.5 font-sans text-[11px] font-bold uppercase tracking-wide", optional ? "bg-surface text-muted" : "bg-amber-50 text-amber-800")}>{optional ? "Optional" : "Required"}</span>}
          </h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export interface EditorStep {
  id: string;
  title: string;
  optional?: boolean;
  done: boolean;
  /** what's still needed, in plain words */
  missing?: string;
}

/** the steps down the page, with a tick for each one done; click one to jump to it */
function StepList({ steps }: { steps: EditorStep[] }) {
  const required = steps.filter((x) => !x.optional);
  const doneCount = required.filter((x) => x.done).length;
  return (
    <section className="rounded-3xl bg-white p-5 ring-1 ring-line">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-brand-900">Your progress</h2>
        <span className="text-sm font-semibold text-muted">
          {doneCount} of {required.length} required
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-[#11795C] transition-all" style={{ width: `${(doneCount / required.length) * 100}%` }} />
      </div>
      <ol className="mt-4 space-y-1">
        {steps.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => document.getElementById(x.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-surface"
            >
              <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", x.done ? "bg-[#11795C] text-white" : "bg-surface text-muted ring-1 ring-line")}>
                {x.done ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
              </span>
              <span className={cn("min-w-0 flex-1", x.done ? "text-muted" : "font-semibold text-ink")}>{x.title}</span>
              {x.optional && !x.done && <span className="text-xs text-muted">optional</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Field({ label, hint, small, className, children }: { label: string; hint?: string; small?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("block", className)}>
      {/* dropdowns show their own label */}
      {label && <span className={cn("mb-1.5 block font-semibold text-ink", small ? "text-xs" : "text-sm")}>{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </div>
  );
}

function Toggle({ on, onChange, Icon, title, text }: { on: boolean; onChange: (v: boolean) => void; Icon: typeof Box; title: string; text: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn("flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ring-1 transition-colors", on ? "bg-brand-50 ring-brand/40" : "bg-white ring-line hover:bg-surface/60")}
    >
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", on ? "bg-brand text-white" : "bg-surface text-muted")}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-xs text-muted">{text}</span>
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

function Stepper({ value, min, max, onChange, suffix }: { value: number; min: number; max: number; onChange: (n: number) => void; suffix?: (n: number) => string }) {
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n) || 0));
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Less" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} className="flex size-10 items-center justify-center rounded-xl ring-1 ring-line hover:bg-surface disabled:opacity-40">
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <input className="input w-20 text-center tabular-nums" type="number" min={min} max={max} value={value} onChange={(e) => onChange(clamp(Number(e.target.value)))} />
      <button type="button" aria-label="More" disabled={value >= max} onClick={() => onChange(clamp(value + 1))} className="flex size-10 items-center justify-center rounded-xl ring-1 ring-line hover:bg-surface disabled:opacity-40">
        <Plus className="size-4" aria-hidden="true" />
      </button>
      {suffix && <span className="text-sm text-muted">{suffix(value)}</span>}
    </div>
  );
}

function ChipField<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div>
      <span className="mb-2 block text-sm font-semibold text-ink">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition-colors", on ? "bg-brand-900 text-white ring-brand-900" : "bg-white text-ink ring-line hover:ring-brand/40")}
            >
              {on && <Check className="size-3.5" aria-hidden="true" />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ListField({ label, hint, items, onChange, placeholder }: { label: string; hint?: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t) onChange([...items, t]);
    setDraft("");
  };
  return (
    <Field label={label} hint={hint}>
      <ul className="mb-2 space-y-1.5">
        {items.map((h, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl bg-surface/70 py-1 pl-3 pr-1 text-sm">
            <Check className="size-4 shrink-0 text-brand" aria-hidden="true" />
            <input className="min-w-0 flex-1 bg-transparent py-1 outline-none" value={h} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-red-600">
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input
          className="input"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn-outline shrink-0" onClick={add}>
          <Plus className="size-4" aria-hidden="true" /> Add
        </button>
      </div>
    </Field>
  );
}
