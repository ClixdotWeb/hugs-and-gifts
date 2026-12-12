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
  Type,
  Wand2,
  X,
} from "lucide-react";
import { deleteProduct, discardPhoto, restoreBuiltIn, saveProduct, signPhotoUpload } from "@/app/admin/actions";
import { StatusPill } from "@/components/admin/bits";
import { viewerLook } from "@/components/editor/model-look";
import { useSampleArt } from "@/components/product/ProductGallery";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { categories } from "@/data/categories";
import { defaultFinish, hasFinishes } from "@/data/finishes";
import { MODEL_CHOICES, defaultOptions, profileFor } from "@/data/product-profiles";
import type { MockupKind, Occasion, PhotoSlot, Product, Recipient, SizeOption } from "@/data/types";
import { autoModelOf } from "@/lib/admin/three-d";
import { cn } from "@/lib/format";

const Viewer3D = dynamic(() => import("@/components/editor/Viewer3D"), {
  ssr: false,
  loading: () => <PreviewNote text="Building the 3D view..." />,
});

type Status = "published" | "draft" | "hidden";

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

/** photo spaces laid out in a simple grid (1 = the whole print) */
function gridSlots(n: number): PhotoSlot[] {
  if (n <= 0) return [];
  if (n === 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  const cols = n <= 2 ? 2 : n <= 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const g = 0.02;
  return Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return { x: c / cols + g / 2, y: r / rows + g / 2, w: 1 / cols - g, h: 1 / rows - g };
  });
}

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

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        {/* ───── basics ───── */}
        <Card title="Basics" subtitle="What the product is and where it lives in the shop">
          <Field label="Product name">
            <input
              className="input text-[15px]"
              value={p.name}
              placeholder="e.g. Personalised Magic Mug"
              onChange={(e) => setP((x) => ({ ...x, name: e.target.value, slug: slugTouched ? x.slug : slugify(e.target.value) }))}
            />
          </Field>
          <Field label="Web address" hint={init.isNew ? "Made from the name. You can change it before the first save." : "Fixed once a product is saved, so links keep working."}>
            <div className="flex items-center overflow-hidden rounded-xl border border-line bg-surface/60 text-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
              <span className="pl-3.5 text-muted">/product/</span>
              <input
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-3.5 outline-none disabled:text-muted"
                value={p.slug}
                disabled={!init.isNew}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
              />
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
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
          <Field label="Product type" hint="Shoppers filter by this, e.g. Mug, Photo Frame, Keychain.">
            <input className="input" list="product-types" value={p.type} onChange={(e) => set("type", e.target.value)} placeholder="e.g. Mug" />
            <datalist id="product-types">
              {init.types.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>
          <Field label="Short description" hint="One line under the name.">
            <input className="input" value={p.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} placeholder="e.g. Reveals your photo when filled with hot drinks" />
          </Field>
          <Field label="Full description">
            <textarea className="input min-h-28 leading-relaxed" value={p.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <ListField label="Highlights" hint="Short points shown with a tick." items={p.highlights} onChange={(v) => set("highlights", v)} placeholder="e.g. Dishwasher safe" />
        </Card>

        {/* ───── photos ───── */}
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

        {/* ───── 3D effect ───── */}
        <ThreeDCard p={p} onChange={(v) => set("view3d", v)} />

        {/* ───── sizes & prices ───── */}
        <SizesCard p={p} setP={setP} />

        {/* ───── personalisation ───── */}
        <Card title="Personalisation" subtitle="What customers can add to the product">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="" hint="How the live preview draws the product.">
              <SelectMenu label="Looks like" value={p.personalisation.mockup} onChange={(v) => setPers({ mockup: v as MockupKind })} options={MOCKUPS} />
            </Field>
            <Field label="Photos customers add" hint="0 = a name-only product.">
              <Stepper
                value={p.personalisation.photoSlots.length}
                min={0}
                max={12}
                onChange={(n) => setPers({ photoSlots: gridSlots(n) })}
                suffix={(n) => (n === 1 ? "photo" : "photos")}
              />
            </Field>
          </div>
          <Toggle
            on={p.personalisation.allowText}
            onChange={(v) => setPers({ allowText: v })}
            Icon={Type}
            title="Customers can add text"
            text="A name, date or message on the design."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Most a customer can order">
              <Stepper value={p.maxQuantity} min={1} max={500} onChange={(n) => set("maxQuantity", n)} />
            </Field>
            <Field label="Days to make before dispatch">
              <Stepper value={p.dispatchDays} min={0} max={30} onChange={(n) => set("dispatchDays", n)} suffix={(n) => (n === 1 ? "day" : "days")} />
            </Field>
          </div>
        </Card>

        {/* ───── shop details ───── */}
        <Card title="In the shop" subtitle="Helps customers find it when they browse by occasion or person">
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
          <div className="mt-4 grid gap-2">
            <button type="button" disabled={saving || !init.canSave} onClick={() => save("published")} className="btn-primary w-full py-3 text-[15px]">
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
              {status === "published" ? "Save changes" : "Save & publish"}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={saving || !init.canSave} onClick={() => save("draft")} className="btn-outline">
                Save as draft
              </button>
              <button type="button" disabled={saving || !init.canSave} onClick={() => save("hidden")} className="btn-outline">
                Save hidden
              </button>
            </div>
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

/* ───────────── 3D ───────────── */

function ThreeDCard({ p, onChange }: { p: Product; onChange: (v: Product["view3d"]) => void }) {
  const auto = useMemo(() => autoModelOf(p), [p]);
  const on = p.view3d ? p.view3d.enabled : auto.on;
  // switching on a product with no automatic model starts from the closest one
  const guess = MODEL_CHOICES.find((m) => m.id === ({ mug: "mug", phone: "phone", keychain: "keychain", canvas: "canvas", acrylic: "acrylic" } as Record<string, string>)[p.personalisation.mockup]) ?? MODEL_CHOICES.find((m) => m.id === "frame")!;
  const turnOn = () => onChange(auto.on ? undefined : { enabled: true, model: guess.id, look: guess.look });
  const chosen = p.view3d?.model ? `${p.view3d.model}|${p.view3d.look ?? ""}` : "auto";
  const pick = (id: string) => {
    if (id === "auto") turnOn();
    else {
      const [model, look] = id.split("|");
      onChange({ enabled: true, model, look: look || undefined });
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      {/* the big switch */}
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => (on ? onChange({ enabled: false }) : turnOn())}
        className={cn(
          "flex w-full items-center gap-4 p-5 text-left transition-colors sm:p-6",
          on ? "bg-gradient-to-br from-brand-900 to-brand-700 text-white" : "bg-white hover:bg-surface/60",
        )}
      >
        <span className={cn("flex size-14 shrink-0 items-center justify-center rounded-2xl", on ? "bg-white/15" : "bg-brand-50 text-brand")}>
          <Box className={cn("size-7", on && "animate-[spin_8s_linear_infinite]")} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-lg font-bold">Show this product in 3D</span>
          <span className={cn("block text-sm", on ? "text-white/75" : "text-muted")}>
            {on ? "Customers can turn it around with their finger or mouse, with their own photos on it." : "Customers see the product photos only."}
          </span>
        </span>
        <span className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", on ? "bg-brand-300" : "bg-line")}>
          <span className={cn("absolute top-1 size-6 rounded-full bg-white shadow transition-all", on ? "left-7" : "left-1")} />
        </span>
      </button>

      {on && (
        <div className="space-y-3 p-5 sm:p-6">
          <p className="text-sm font-semibold text-ink">Which 3D model?</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {auto.on && <ModelTile active={chosen === "auto"} onClick={() => pick("auto")} title="Automatic" text={`${auto.label} · recommended`} Icon={Wand2} highlight />}
            {MODEL_CHOICES.map((m) => {
              const id = `${m.id}|${m.look ?? ""}`;
              return <ModelTile key={id} active={chosen === id} onClick={() => pick(id)} title={m.label} />;
            })}
          </div>
          {!auto.on && <p className="text-xs text-muted">This kind of product has no automatic 3D model, so pick the one that looks closest.</p>}
        </div>
      )}
    </section>
  );
}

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
  const size = p.sizes[0];
  const ok = has3d && !!size && size.widthIn > 0 && size.heightIn > 0;
  const art = useSampleArt(ok, (profile.startPhotos ?? 1) >= 2, ok ? size.widthIn / size.heightIn : 1, p.personalisation.photoSlots);
  const key = `${profile.model3d}-${profile.look}-${size?.widthIn}-${size?.heightIn}-${p.personalisation.photoSlots.length}`;

  return (
    <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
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
            slots={p.personalisation.photoSlots}
            phone={profile.id === "phone" ? size.id : undefined}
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
      </div>
      <div className="px-5 py-4">
        <p className="truncate font-heading font-bold text-brand-900">{p.name || "Untitled product"}</p>
        <p className="text-sm text-muted">{has3d ? "This is how customers will see it, with sample photos." : "3D is off for this product."}</p>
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
    <Card title="Photos" subtitle="The first photo is the one shown in the shop. Use clear, bright product photos.">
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

function SizesCard({ p, setP }: { p: Product; setP: React.Dispatch<React.SetStateAction<Product>> }) {
  const setSize = (i: number, patch: Partial<SizeOption>) => setP((x) => ({ ...x, sizes: x.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const num = (v: string) => (v === "" ? 0 : Number(v));
  return (
    <Card title="Sizes & prices" subtitle="Each size customers can choose, with its print area in inches and its price in ₹">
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
            <Field label="Was ₹" small>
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

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div>
        <h2 className="font-heading text-lg font-bold text-brand-900">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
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
