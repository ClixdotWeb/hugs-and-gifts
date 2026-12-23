"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImageIcon,
  ImagePlus,
  LayoutGrid,
  MessageSquareQuote,
  Palette,
  Move,
  RefreshCw,
  RectangleHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { SelectMenu } from "@/components/ui/SelectMenu";
import type { DetailRow } from "@/data/product-details";
import { defaultOptions, mugColours, optionsSummary, profileFor } from "@/data/product-profiles";
import type { Product } from "@/data/types";
import cloudinaryLoader from "@/lib/cloudinary-loader";
import { samplePhotos } from "@/data/sample-photos";
import { deleteDesign, saveDesign, type StoredDesign } from "@/lib/design-db";
import { cn, formatINR } from "@/lib/format";
import { linePrice } from "@/lib/pricing";
import type { EditorResult } from "./Editor";
import { editorFonts } from "./fonts";
import { viewerLook } from "./model-look";
import {
  MESSAGE_FONTS,
  PANEL_ACCENTS,
  PANEL_BACKGROUNDS,
  PANEL_KINDS,
  PANEL_NAMES,
  PANEL_QUOTES,
  emptyPanel,
  monthName,
  panelRects,
  panelSummary,
  photoCountOf,
  renderPanelArt,
  slotAspect,
  startPanelDesign,
  type PanelDesign,
  type PanelKind,
  type PanelState,
} from "./panel-mug";
import { drawMockup, fontStr } from "./render";
import { PhotoAdjust } from "./PhotoAdjust";
import { LowResWarning, SizeFinishStep, type Quote } from "./SizeFinishStep";
import type { EditorPhoto } from "./types";

const Viewer3D = dynamic(() => import("./Viewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#ECEAE7]">
      <p className="text-[13px] text-muted">Building the 3D mug...</p>
    </div>
  ),
});

/** sample photos shown in empty photo spaces until the customer adds their own */
const SAMPLES = samplePhotos(9).map((src) => cloudinaryLoader({ src, width: 640, quality: 70 }));

const KIND_ICON: Record<PanelKind, typeof ImageIcon> = { photo: ImageIcon, collage: LayoutGrid, calendar: CalendarDays, message: MessageSquareQuote };
const HEADINGS = ["Happy Birthday", "Happy Anniversary", "Our Special Day", "Save the Date", "Welcome Little One"];
const uid = () => `ph_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    if (/^https?:/.test(url)) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image"));
    img.src = url;
  });
}

/**
 * The Story Panel mug's designer. Step 1: the mug's wrap in three panels (left side, front, right
 * side); for each the customer picks a photo, a collage, a calendar or a message, with a live 3D mug
 * that turns to the panel being edited. Step 2 is the shared "Colour & size" step.
 */
export default function PanelMugEditor({
  product,
  details,
  sizeId: startSizeId,
  quantity: startQty,
  quoteFor,
  startOptions,
  initial,
  onClose,
  onSave,
}: {
  product: Product;
  details?: DetailRow[];
  sizeId: string;
  quantity: number;
  quoteFor: (sizeId: string, finishId: undefined, qty: number) => Quote;
  startOptions?: Record<string, string>;
  initial?: StoredDesign;
  onClose: () => void;
  onSave: (r: EditorResult) => void;
}) {
  const profile = useMemo(() => profileFor(product), [product]);
  const [design, setDesign] = useState<PanelDesign>(() => initial?.design.panelMug ?? startPanelDesign());
  const [photos, setPhotos] = useState<Map<string, EditorPhoto>>(new Map());
  const [samples, setSamples] = useState<HTMLImageElement[]>([]);
  const [active, setActive] = useState(0);
  const [view, setView] = useState<"3d" | "flat">("3d");
  const [step, setStep] = useState<"design" | "review">("design");
  const [opts, setOpts] = useState<Record<string, string>>(() => ({ ...defaultOptions(profile), ...startOptions, ...initial?.design.options }));
  const [sizeId, setSizeId] = useState(startSizeId);
  const [qty, setQty] = useState(startQty);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef<{ panel: number; slot: number }>({ panel: 0, slot: 0 });
  const flatRef = useRef<HTMLCanvasElement>(null);

  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0];
  const aspect = size.widthIn / size.heightIn;
  const optSum = optionsSummary(profile, opts);
  const quoteOf = (id: string, q: number): Quote => {
    const b = quoteFor(id, undefined, 1);
    const unit = b.unit + optSum.delta;
    const l = linePrice(unit, q);
    return { unit, mrp: b.mrp ? b.mrp + optSum.delta : undefined, total: l.total, pct: l.pct };
  };
  const quote = quoteOf(size.id, qty);

  /* ── fonts, sample photos and a saved design's photos ── */
  useEffect(() => {
    Promise.all(editorFonts.map((f) => document.fonts.load(fontStr(f, 40)))).then(() => setFontsReady((n) => n + 1));
    Promise.allSettled(SAMPLES.map(loadImage)).then((r) => setSamples(r.flatMap((x) => (x.status === "fulfilled" ? [x.value] : []))));
  }, []);
  useEffect(() => {
    if (!initial) return;
    let live = true;
    Promise.all(
      initial.photos.map(async (p) => {
        const url = URL.createObjectURL(p.blob);
        return { ...p, url, img: await loadImage(url) } as EditorPhoto;
      }),
    ).then((list) => live && setPhotos(new Map(list.map((p) => [p.id, p]))));
    return () => {
      live = false;
    };
  }, [initial]);
  // close on Escape; lock the page behind
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (step === "review" ? setStep("design") : onClose());
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [step, onClose]);

  /* ── drawing ── */
  const renderArt = useCallback(
    (W: number, withSamples: boolean, outline?: number) =>
      renderPanelArt(
        document.createElement("canvas"),
        W,
        aspect,
        design,
        (id) => photos.get(id)?.img,
        withSamples ? (i) => samples[i % Math.max(1, samples.length)] : undefined,
        outline,
      ),
    // fontsReady: redraw once the fonts arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aspect, design, photos, samples, fontsReady],
  );

  // the 3D mug's print (a moment after the last change, so typing stays smooth)
  const [art3d, setArt3d] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setArt3d(renderArt(1600, true).toDataURL("image/jpeg", 0.9)), art3d ? 220 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderArt]);

  // the flat print, with the panel being edited outlined
  useEffect(() => {
    const c = flatRef.current;
    if (!c || view !== "flat" || step !== "design") return;
    const src = renderArt(1500, true, active);
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d")!.drawImage(src, 0, 0);
  }, [renderArt, view, active, step]);

  /* ── editing ── */
  const panel = design.panels[active];
  // which photo of the current panel is being adjusted (zoom / position)
  // (remembered with its panel, so switching to another panel closes it)
  const [adjustAt, setAdjustAt] = useState<{ panel: number; slot: number } | null>(null);
  const adjusting = adjustAt?.panel === active ? adjustAt.slot : null;
  const setAdjusting = (slot: number | null) => setAdjustAt(slot === null ? null : { panel: active, slot });
  const setPanel = (i: number, patch: Partial<PanelState>) =>
    setDesign((d) => {
      const panels = [...d.panels] as PanelDesign["panels"];
      panels[i] = { ...panels[i], ...patch };
      return { ...d, panels };
    });
  const setKind = (kind: PanelKind) => {
    if (kind === panel.kind) return;
    // photos already chosen stay with the panel when switching between photo and collage
    const keep = kind === "photo" || kind === "collage" ? panel.photos : panel.photos;
    const fresh = emptyPanel(kind);
    setPanel(active, { ...fresh, kind, photos: keep, collage: panel.collage, heading: kind === "message" && panel.kind !== "message" ? fresh.heading : panel.heading });
    setError(undefined);
  };

  const pickPhoto = (slot: number) => {
    target.current = { panel: active, slot };
    fileRef.current?.click();
  };
  const addFiles = async (files: FileList) => {
    setError(undefined);
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return setError("Please choose image files (JPG, PNG or WebP).");
    const added: EditorPhoto[] = [];
    for (const file of list.slice(0, 4)) {
      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} is over 25 MB. Please choose a smaller file.`);
        continue;
      }
      try {
        const url = URL.createObjectURL(file);
        const img = await loadImage(url);
        added.push({ id: uid(), name: file.name, width: img.naturalWidth, height: img.naturalHeight, blob: file, url, img });
      } catch {
        setError(`We couldn't open ${file.name}. HEIC photos may need converting to JPG first.`);
      }
    }
    if (!added.length) return;
    setPhotos((prev) => new Map([...prev, ...added.map((p) => [p.id, p] as const)]));
    const { panel: pi, slot } = target.current;
    setDesign((d) => {
      const p = d.panels[pi];
      const n = photoCountOf(p);
      const next = Array.from({ length: n }, (_, k) => p.photos[k]);
      // the chosen space first, then any empty ones after it
      const order = [slot, ...next.map((_, k) => k).filter((k) => k !== slot && !next[k])];
      const crops = [...(p.crops ?? [])];
      order.slice(0, added.length).forEach((k, j) => {
        next[k] = added[j].id;
        crops[k] = undefined;
      });
      const panels = [...d.panels] as PanelDesign["panels"];
      panels[pi] = { ...p, photos: next, crops };
      return { ...d, panels };
    });
    // one photo added: show its Adjust box right away, so they see they can move and zoom it
    if (added.length === 1) setAdjustAt({ panel: pi, slot });
  };
  const removePhoto = (slot: number) => {
    const next = [...panel.photos];
    next[slot] = undefined;
    const crops = [...(panel.crops ?? [])];
    crops[slot] = undefined;
    setPanel(active, { photos: next, crops });
    if (adjusting === slot) setAdjusting(null);
  };

  /* ── checks and saving ── */
  const emptySpaces = design.panels.map((p) => Array.from({ length: photoCountOf(p) }, (_, k) => p.photos[k]).filter((x) => !x).length);
  const usedIds = design.panels.flatMap((p) => p.photos.slice(0, photoCountOf(p)).filter(Boolean) as string[]);
  const lowRes = usedIds.some((id) => {
    const p = photos.get(id);
    return p ? Math.min(p.width, p.height) < 500 : false;
  });

  const next = () => {
    const i = emptySpaces.findIndex((n) => n > 0);
    if (i >= 0) {
      setActive(i);
      setError(`Add ${emptySpaces[i] === 1 ? "a photo" : `${emptySpaces[i]} photos`} to the ${PANEL_NAMES[i].toLowerCase()} panel, or choose a calendar or message for it instead.`);
      return;
    }
    setError(undefined);
    setStep("review");
  };

  const save = async () => {
    setSaving(true);
    setError(undefined);
    try {
      const art = renderArt(720, false);
      const thumb = document.createElement("canvas");
      thumb.width = thumb.height = 240;
      const cols = mugColours(profile, opts);
      drawMockup(thumb.getContext("2d")!, 240, "mug", art, "rectangle", undefined, { tint: cols.tint, body: cols.body, faceU: 0.5 });
      const thumbnail = thumb.toDataURL("image/jpeg", 0.8);
      const id = initial?.id ?? `ds_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const used = new Set(usedIds);
      await saveDesign({
        id,
        productSlug: product.slug,
        design: { shape: "rectangle", slots: [], texts: [], options: opts, panelMug: design },
        photos: [...photos.values()].filter((p) => used.has(p.id)).map(({ id, name, width, height, blob }) => ({ id, name, width, height, blob })),
        thumbnail,
        updatedAt: Date.now(),
      });
      if (!initial) deleteDesign(`draft-${product.slug}`).catch(() => {});
      onSave({
        designId: id,
        thumbnail,
        lowRes,
        sizeId: size.id,
        sizeLabel: size.label,
        unitPrice: quote.unit,
        unitMrp: quote.mrp,
        optionsLabel: [optSum.label, panelSummary(design)].filter(Boolean).join(" · "),
        quantity: qty,
        options: opts,
        art: renderArt(1600, false).toDataURL("image/jpeg", 0.92),
        photoCount: 3,
        shape: "rectangle",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong saving your design.");
      setSaving(false);
    }
  };

  const look = viewerLook(profile, opts);
  const ctaLabel = step === "review" ? (saving ? "Saving…" : initial ? "Update cart" : "Add to cart") : `Next: ${profile.stepTitle}`;

  return (
    <div className={cn("fixed inset-0 z-[80] flex flex-col", step === "review" ? "bg-white" : "bg-[#f7f9fc]")} role="dialog" aria-modal="true" aria-labelledby="panel-mug-title">
      {/* hidden font samples make sure @font-face rules are present for the canvas */}
      <div aria-hidden="true" className="pointer-events-none absolute h-0 overflow-hidden opacity-0">
        {editorFonts.map((f) => (
          <span key={f.id} className={f.className}>
            Aa
          </span>
        ))}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload photos"
        onChange={(e) => {
          if (e.target.files) void addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
        <div>
          <button
            type="button"
            onClick={() => (step === "review" ? setStep("design") : onClose())}
            className="flex size-10 items-center justify-center rounded-xl border border-line bg-white hover:bg-surface"
            aria-label={step === "review" ? "Back to design" : "Close without saving"}
          >
            {step === "review" ? <ArrowLeft className="size-5" aria-hidden="true" /> : <X className="size-5" aria-hidden="true" />}
          </button>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">Step {step === "design" ? 1 : 2} of 2</p>
          <h2 id="panel-mug-title" className="text-base font-bold sm:text-lg">
            {step === "design" ? "Design your 3 panels" : profile.stepTitle}
          </h2>
        </div>
        <div />
      </header>

      {step === "design" ? (
        <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
          <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-3 px-3 pb-28 sm:gap-4 sm:px-5 lg:h-full lg:grid-cols-[minmax(0,1fr)_440px] lg:pb-5">
            {/* ── preview ── */}
            <section className="flex min-h-0 min-w-0 flex-col gap-3 lg:pb-2">
              <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-3xl bg-[#ECEAE7] ring-1 ring-line sm:aspect-[4/3] lg:aspect-auto lg:min-h-0 lg:flex-1 lg:shrink">
                {view === "3d" ? (
                  art3d && <Viewer3D art={art3d} {...look} sides={3} turnTo={active} w={size.widthIn} h={size.heightIn} />
                ) : (
                  <div className="flex size-full items-center justify-center bg-[linear-gradient(180deg,#eef2f6,#e3e8ee)] p-4 sm:p-8">
                    <canvas
                      ref={flatRef}
                      className="max-h-full w-full max-w-[900px] cursor-pointer rounded-lg bg-white shadow-[0_18px_40px_-20px_rgba(29,53,87,0.45)]"
                      role="img"
                      aria-label="The whole mug print, laid flat. Tap a panel to edit it."
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        const x = ((e.clientX - r.left) / r.width) * 1500;
                        const i = panelRects(1500, 1500 / aspect).findIndex((p) => x >= p.x - 20 && x <= p.x + p.w + 20);
                        if (i >= 0) setActive(i);
                      }}
                    />
                  </div>
                )}
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 rounded-full bg-white/90 p-1 shadow-soft ring-1 ring-black/5 backdrop-blur sm:bottom-auto sm:left-3 sm:top-3 sm:translate-x-0" role="group" aria-label="Preview">
                  {[
                    { id: "3d" as const, label: "3D mug", Icon: Box },
                    { id: "flat" as const, label: "Flat print", Icon: RectangleHorizontal },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      aria-pressed={view === b.id}
                      onClick={() => setView(b.id)}
                      className={cn("flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition-colors", view === b.id ? "bg-brand text-white" : "text-ink hover:bg-black/5")}
                    >
                      <b.Icon className="size-4" aria-hidden="true" /> {b.label}
                    </button>
                  ))}
                </div>
                {usedIds.length === 0 && (
                  <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-brand-900 shadow-soft ring-1 ring-line sm:left-auto sm:right-3 sm:text-xs">Sample photos</span>
                )}
              </div>
              {/* the three panels: tap to edit (the mug turns to it) */}
              <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Mug panels">
                {design.panels.map((p, i) => {
                  const Icon = KIND_ICON[p.kind];
                  const missing = emptySpaces[i];
                  return (
                    <button
                      key={i}
                      type="button"
                      role="tab"
                      aria-selected={active === i}
                      aria-label={`${PANEL_NAMES[i]}: ${PANEL_KINDS.find((k) => k.id === p.kind)!.label}`}
                      onClick={() => setActive(i)}
                      className={cn(
                        "relative flex min-h-[64px] items-center gap-2 rounded-2xl bg-white px-2 py-2 text-left ring-1 transition-all sm:gap-2.5 sm:p-3",
                        active === i ? "ring-2 ring-brand shadow-[0_10px_30px_-18px_rgba(46,103,165,0.7)]" : "ring-line hover:ring-brand/40",
                      )}
                    >
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-10", active === i ? "bg-brand text-white" : "bg-brand-50 text-brand")}>
                        <Icon className="size-[18px]" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted sm:text-[11px]">
                          <span className="sm:hidden">{["Left", "Front", "Right"][i]}</span>
                          <span className="max-sm:hidden">{PANEL_NAMES[i]}</span>
                        </span>
                        <span className="block truncate text-[13px] font-bold text-ink sm:text-sm">{PANEL_KINDS.find((k) => k.id === p.kind)!.label}</span>
                      </span>
                      {missing > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-500 ring-2 ring-white" aria-label={`${missing} photo${missing > 1 ? "s" : ""} to add`} />}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ── controls ── */}
            <section className="flex min-h-0 min-w-0 flex-col rounded-3xl bg-white ring-1 ring-line lg:overflow-hidden">
              <div className="min-h-0 flex-1 space-y-5 p-4 sm:space-y-6 sm:p-5 lg:overflow-y-auto">
                <div>
                  <h3 className="text-[15px] font-bold text-ink">
                    What goes on the <span className="text-brand">{PANEL_NAMES[active].toLowerCase()}</span>?
                  </h3>
                  <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-2">
                    {PANEL_KINDS.map((k) => {
                      const Icon = KIND_ICON[k.id];
                      const on = panel.kind === k.id;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setKind(k.id)}
                          className={cn("relative flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center ring-1 transition-all sm:flex-row sm:items-start sm:gap-2.5 sm:p-3 sm:text-left", on ? "bg-brand-50 ring-2 ring-brand" : "ring-line hover:bg-surface/60 hover:ring-brand/40")}
                        >
                          <Icon className={cn("size-6 shrink-0 sm:mt-0.5 sm:size-5", on ? "text-brand" : "text-muted")} aria-hidden="true" />
                          <span>
                            <span className="block text-[13px] font-bold text-ink sm:text-sm">{k.label}</span>
                            <span className="hidden text-xs leading-snug text-muted sm:block">{k.text}</span>
                          </span>
                          {on && (
                            <span className="absolute right-1.5 top-1.5 hidden size-5 items-center justify-center rounded-full bg-brand text-white sm:flex">
                              <Check className="size-3" aria-hidden="true" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(panel.kind === "photo" || panel.kind === "collage") && (
                  <div className="space-y-4">
                    {panel.kind === "collage" && (
                      <Group label="Photos in the collage">
                        <div className="flex gap-2">
                          {([2, 3, 4] as const).map((n) => (
                            <button
                              key={n}
                              type="button"
                              aria-pressed={panel.collage === n}
                              onClick={() => setPanel(active, { collage: n })}
                              className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold ring-1", panel.collage === n ? "bg-brand-900 text-white ring-brand-900" : "ring-line hover:bg-surface")}
                            >
                              <CollageIcon n={n} on={panel.collage === n} /> {n} photos
                            </button>
                          ))}
                        </div>
                      </Group>
                    )}
                    <Group label={panel.kind === "photo" ? "Your photo" : "Your photos"} hint={panel.kind === "collage" ? "You can pick several photos at once." : "A portrait (tall) photo fits best."}>
                      <div className={cn("grid gap-2", panel.kind === "photo" ? "grid-cols-3" : "grid-cols-4")}>
                        {Array.from({ length: photoCountOf(panel) }, (_, k) => {
                          const ph = panel.photos[k] ? photos.get(panel.photos[k]!) : undefined;
                          return (
                            <div key={k} className="flex flex-col gap-1.5">
                            <div className={cn("relative overflow-hidden rounded-2xl ring-1", adjusting === k ? "ring-2 ring-brand" : "ring-line", panel.kind === "photo" ? "aspect-[4/5]" : "aspect-square")}>
                              {ph ? (
                                <>
                                  {/* tapping the photo itself opens Adjust */}
                                  <button type="button" onClick={() => setAdjusting(adjusting === k ? null : k)} aria-label={`Adjust photo ${k + 1}: move and zoom it`} className="group block size-full">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={ph.url} alt="" className="size-full object-cover object-top" />
                                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100">
                                      <Move className="size-6 text-white drop-shadow" aria-hidden="true" />
                                    </span>
                                  </button>
                                  <div className="absolute right-1 top-1 flex gap-1">
                                    <button type="button" onClick={() => pickPhoto(k)} aria-label="Replace photo" title="Replace" className="flex size-7 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft hover:bg-white">
                                      <RefreshCw className="size-3.5" aria-hidden="true" />
                                    </button>
                                    <button type="button" onClick={() => removePhoto(k)} aria-label="Remove photo" title="Remove" className="flex size-7 items-center justify-center rounded-full bg-white/95 text-red-600 shadow-soft hover:bg-white">
                                      <Trash2 className="size-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <button type="button" onClick={() => pickPhoto(k)} className="flex size-full flex-col items-center justify-center gap-1 border-2 border-dashed border-brand/30 bg-brand-50/50 text-brand hover:bg-brand-50">
                                  <ImagePlus className="size-5" aria-hidden="true" />
                                  <span className="text-[11px] font-semibold">Add</span>
                                </button>
                              )}
                            </div>
                            {ph && (
                              <button
                                type="button"
                                onClick={() => setAdjusting(adjusting === k ? null : k)}
                                aria-pressed={adjusting === k}
                                className={cn(
                                  "inline-flex h-8 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors",
                                  adjusting === k ? "bg-brand text-white" : "bg-brand-50 text-brand ring-1 ring-brand-200 hover:bg-brand-100",
                                )}
                              >
                                <Move className="size-3.5" aria-hidden="true" />
                                {adjusting === k ? "Adjusting" : "Adjust"}
                              </button>
                            )}
                            </div>
                          );
                        })}
                      </div>
                      {adjusting !== null && panel.photos[adjusting] && photos.get(panel.photos[adjusting]!) && (
                        <div className="mt-3">
                          <PhotoAdjust
                            img={photos.get(panel.photos[adjusting]!)!.img}
                            aspect={slotAspect(panel, adjusting, aspect)}
                            crop={panel.crops?.[adjusting]}
                            onChange={(c) => {
                              const crops = [...(panel.crops ?? [])];
                              crops[adjusting] = c;
                              setPanel(active, { crops });
                            }}
                            onClose={() => setAdjusting(null)}
                          />
                        </div>
                      )}
                      {adjusting === null && panel.photos.some(Boolean) && (
                        <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
                          <Move className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Head or face cut off? Tap <b>Adjust</b> under the photo to move or zoom it.
                          </span>
                        </p>
                      )}
                    </Group>
                  </div>
                )}

                {panel.kind === "calendar" && (
                  <div className="space-y-4">
                    <Group label="Heading">
                      <input className="input" value={panel.heading} maxLength={28} onChange={(e) => setPanel(active, { heading: e.target.value })} placeholder="e.g. Happy Birthday" />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {HEADINGS.map((h) => (
                          <Chip key={h} on={panel.heading === h} onClick={() => setPanel(active, { heading: h })}>
                            {h}
                          </Chip>
                        ))}
                      </div>
                    </Group>
                    <Group label="Name">
                      <input className="input" value={panel.name} maxLength={24} onChange={(e) => setPanel(active, { name: e.target.value })} placeholder="e.g. Ammu" />
                    </Group>
                    <Group label="">
                      <div className="flex items-end gap-2">
                        <button type="button" aria-label="Previous month" onClick={() => setPanel(active, panel.month === 0 ? { month: 11, year: panel.year - 1, markDay: 0 } : { month: panel.month - 1, markDay: 0 })} className="flex size-11 items-center justify-center rounded-xl ring-1 ring-line hover:bg-surface">
                          <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <div className="flex-1">
                          <SelectMenu
                            label="Month"
                            value={String(panel.month)}
                            onChange={(v) => setPanel(active, { month: Number(v), markDay: 0 })}
                            options={Array.from({ length: 12 }, (_, m) => ({ value: String(m), label: monthName(m) }))}
                          />
                        </div>
                        <input
                          className="input w-24 text-center tabular-nums"
                          type="number"
                          aria-label="Year"
                          value={panel.year}
                          min={1950}
                          max={2100}
                          onChange={(e) => setPanel(active, { year: Math.min(2100, Math.max(1950, Number(e.target.value) || panel.year)), markDay: 0 })}
                        />
                        <button type="button" aria-label="Next month" onClick={() => setPanel(active, panel.month === 11 ? { month: 0, year: panel.year + 1, markDay: 0 } : { month: panel.month + 1, markDay: 0 })} className="flex size-11 items-center justify-center rounded-xl ring-1 ring-line hover:bg-surface">
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </Group>
                    <Group label="Your special day" hint="Tap a day for a heart">
                      <DayPicker month={panel.month} year={panel.year} day={panel.markDay} onPick={(d) => setPanel(active, { markDay: d === panel.markDay ? 0 : d })} accent={design.accent} />
                    </Group>
                  </div>
                )}

                {panel.kind === "message" && (
                  <div className="space-y-4">
                    <Group label="Pick a quote" hint="Then change any of the words below.">
                      <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
                        {PANEL_QUOTES.map((q) => {
                          const on = panel.heading === q.heading && panel.message === q.message;
                          return (
                            <button
                              key={q.heading}
                              type="button"
                              aria-pressed={on}
                              onClick={() => setPanel(active, { heading: q.heading, message: q.message })}
                              className={cn("w-44 shrink-0 snap-start rounded-2xl p-3 text-left ring-1 transition-all", on ? "bg-brand-50 ring-2 ring-brand" : "ring-line hover:bg-surface/60")}
                            >
                              <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">{q.group}</span>
                              <span className="block text-sm font-bold text-ink">{q.heading}</span>
                              <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{q.message.replace(/\n/g, " ")}</span>
                            </button>
                          );
                        })}
                      </div>
                    </Group>
                    <Group label="Heading">
                      <input className="input" value={panel.heading} maxLength={28} onChange={(e) => setPanel(active, { heading: e.target.value })} placeholder="Leave empty for none" />
                    </Group>
                    <Group label="Message" hint={`${panel.message.length}/140`}>
                      <textarea className="input min-h-24 leading-relaxed" value={panel.message} maxLength={140} onChange={(e) => setPanel(active, { message: e.target.value })} placeholder="Write your message" />
                    </Group>
                    <Group label="From (optional)">
                      <input className="input" value={panel.signoff} maxLength={24} onChange={(e) => setPanel(active, { signoff: e.target.value })} placeholder="e.g. Love, Arjun" />
                    </Group>
                    <Group label="Lettering">
                      <div className="grid grid-cols-3 gap-2">
                        {MESSAGE_FONTS.map((id) => {
                          const f = editorFonts.find((x) => x.id === id)!;
                          return (
                            <button
                              key={id}
                              type="button"
                              aria-pressed={panel.font === id}
                              onClick={() => setPanel(active, { font: id })}
                              className={cn("h-12 rounded-xl text-lg ring-1", f.className, panel.font === id ? "bg-brand-50 text-brand-900 ring-2 ring-brand" : "ring-line hover:bg-surface")}
                            >
                              {f.label}
                            </button>
                          );
                        })}
                      </div>
                    </Group>
                  </div>
                )}

                {/* ── the whole mug ── */}
                <div className="space-y-4 border-t border-line pt-5">
                  <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                    <Palette className="size-4 text-brand" aria-hidden="true" /> Mug style
                  </h3>
                  <Group label="Accent colour" hint="Headings, hearts and weekends">
                    <div className="flex flex-wrap gap-2">
                      {PANEL_ACCENTS.map((c) => (
                        <Swatch key={c.value} color={c.value} label={c.label} on={design.accent === c.value} onClick={() => setDesign((d) => ({ ...d, accent: c.value }))} />
                      ))}
                    </div>
                  </Group>
                  <Group label="Background">
                    <div className="flex flex-wrap gap-2">
                      {PANEL_BACKGROUNDS.map((c) => (
                        <Swatch key={c.value} color={c.value} label={c.label} on={design.background === c.value} onClick={() => setDesign((d) => ({ ...d, background: c.value }))} />
                      ))}
                    </div>
                  </Group>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={design.rounded}
                    onClick={() => setDesign((d) => ({ ...d, rounded: !d.rounded }))}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl p-3 text-left ring-1 ring-line hover:bg-surface/60"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-ink">Rounded photo edges</span>
                      <span className="block text-xs text-muted">A white border and soft shadow, like a printed photo.</span>
                    </span>
                    <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", design.rounded ? "bg-brand" : "bg-line")}>
                      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", design.rounded ? "left-[22px]" : "left-0.5")} />
                    </span>
                  </button>
                </div>
              </div>

              {/* ── next ── */}
              <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:border-t lg:p-4">
                {error && (
                  <p role="alert" className="mb-2 text-sm font-medium text-sale">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  onClick={next}
                  className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(90deg,#3A9BEF,#1E88E5)] px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(30,136,229,0.9)] transition-all hover:-translate-y-px hover:brightness-95 sm:h-14"
                >
                  <span>{ctaLabel}</span>
                  <span className="flex items-center gap-3">
                    <span className="h-6 w-px bg-white/30" aria-hidden="true" />
                    <span className="tabular-nums">from {formatINR(Math.min(...product.sizes.map((x) => quoteOf(x.id, 1).unit)))}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SizeFinishStep
            art={art3d}
            rating={product.rating}
            reviewCount={product.reviewCount}
            about={{ slug: product.slug, name: product.name, short: product.shortDescription, popular: product.popular, newIn: product.newIn, description: product.description, highlights: product.highlights }}
            details={details ? { rows: details, images: product.images, name: product.name } : undefined}
            dispatchDays={product.dispatchDays}
            finishes={false}
            profile={profile}
            options={opts}
            onOption={(g, c) => setOpts((o) => ({ ...o, [g]: c }))}
            sizes={product.sizes}
            sizeId={size.id}
            onSize={setSizeId}
            onFinish={() => {}}
            orientation="Landscape"
            orientations={[]}
            onOrientation={() => {}}
            printW={size.widthIn}
            printH={size.heightIn}
            photoCount={3}
            shape="rectangle"
            qty={qty}
            maxQty={product.maxQuantity}
            onQty={setQty}
            quote={quote}
            quoteFor={(id) => quoteOf(id, qty)}
            warnings={
              <>
                {lowRes && <LowResWarning text="One or more photos are low resolution and may print blurry. The original photo works better than a screenshot." />}
                {error && (
                  <p role="alert" className="text-sm text-sale">
                    {error}
                  </p>
                )}
              </>
            }
            saving={saving}
            ctaLabel={ctaLabel}
            onAdd={() => void save()}
            onReEdit={() => setStep("design")}
            mockup={<span />}
          />
        </div>
      )}
    </div>
  );
}

/* ───────────── small parts ───────────── */

function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      {(label || hint) && (
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="text-sm font-semibold text-ink">{label}</span>
          {hint && <span className="text-right text-xs text-muted">{hint}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition-colors", on ? "bg-brand-900 text-white ring-brand-900" : "bg-white text-ink ring-line hover:ring-brand/40")}>
      {children}
    </button>
  );
}

function Swatch({ color, label, on, onClick }: { color: string; label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={cn("relative size-9 rounded-full ring-1 ring-black/10 transition-transform hover:scale-105", on && "ring-2 ring-brand ring-offset-2")}
      style={{ background: color }}
    >
      {on && <Check className={cn("absolute inset-0 m-auto size-4", ["#FFFFFF", "#FBF6EE", "#EAF3FB", "#FCEEF1", "#EEF5EF"].includes(color) ? "text-brand-900" : "text-white")} aria-hidden="true" />}
    </button>
  );
}

function CollageIcon({ n, on }: { n: 2 | 3 | 4; on: boolean }) {
  const cells = n === 2 ? [[0, 0, 14, 6.5], [0, 7.5, 14, 6.5]] : n === 3 ? [[0, 0, 14, 6.5], [0, 7.5, 6.5, 6.5], [7.5, 7.5, 6.5, 6.5]] : [[0, 0, 6.5, 6.5], [7.5, 0, 6.5, 6.5], [0, 7.5, 6.5, 6.5], [7.5, 7.5, 6.5, 6.5]];
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {cells.map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="1.2" fill={on ? "#fff" : "currentColor"} opacity={on ? 1 : 0.55} />
      ))}
    </svg>
  );
}

/** a tappable month: the chosen day shows as a heart */
function DayPicker({ month, year, day, onPick, accent }: { month: number; year: number; day: number; onPick: (d: number) => void; accent: string }) {
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  return (
    <div className="rounded-2xl bg-surface/60 p-2.5">
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: first }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = i + 1;
          const on = d === day;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={`${d} ${monthName(month)}`}
              onClick={() => onPick(d)}
              className={cn("flex aspect-square items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-colors", on ? "bg-white shadow-soft" : "hover:bg-white")}
            >
              {on ? <Heart className="size-5" fill={accent} stroke={accent} aria-hidden="true" /> : d}
            </button>
          );
        })}
      </div>
    </div>
  );
}
