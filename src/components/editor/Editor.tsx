"use client";

import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Box,
  ArrowRight,
  CalendarDays,
  Quote as QuoteIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  ImageIcon,
  LayoutGrid,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { products as builtInProducts } from "@/data/products";
import { defaultFinish, getFinish, hasFinishes, type Finish } from "@/data/finishes";
import { defaultOptions, mugColours, optionsSummary, profileFor } from "@/data/product-profiles";
import { linePrice } from "@/lib/pricing";
import type { DesignKind, MockupKind, PhotoSlot, PrintShape, SizeOption } from "@/data/types";
import { DESIGN_KINDS } from "@/data/design-kinds";
import { MESSAGE_FONTS, PANEL_ACCENTS, PANEL_QUOTES, startMessage, type MessageArt } from "./panel-mug";
import { deleteDesign, loadDesign, saveDesign, type StoredDesign } from "@/lib/design-db";
import { cn, formatINR } from "@/lib/format";
import { editorFonts } from "./fonts";
import { calendarBandHeight, calendarShape, frameSlots, largestCell, layoutsFor, titleBandHeight, TITLE_SUGGESTIONS, type BorderSize, type GapSize, type Layout } from "./layouts";
import { LowResWarning, SizeFinishStep, type Orientation, type Quote } from "./SizeFinishStep";
import cloudinaryLoader from "@/lib/cloudinary-loader";
import { samplePhotos } from "@/data/sample-photos";
import { viewerLook } from "./model-look";
import { autoOffsetY, drawMockup, fontStr, monthLabel, printDims, qualityOf, renderDesign, slotDpi, slotRect, textBounds } from "./render";
import { emptySlot, type DesignCalendar, type DesignState, type DesignTitle, type EditorPhoto, type PrintSpec, type TextLayer } from "./types";

export interface EditorProduct {
  slug: string;
  name: string;
  category: string;
  slots: PhotoSlot[];
  allowText: boolean;
  mockup: MockupKind;
  sizes: SizeOption[];
  maxQuantity: number;
  rating: number;
  reviewCount: number;
  dispatchDays: number;
  /** shown as product details beside the preview in step 2 */
  description?: string;
  highlights?: string[];
  shortDescription?: string;
  popular?: boolean;
  newIn?: boolean;
  /** product photos and "Product details" rows, shown under step 2 */
  images?: string[];
  details?: { title: string; text: string }[];
  /** the 3D setting from the dashboard */
  view3d?: { enabled: boolean; model?: string; look?: string };
  /** the product's number ("P001" built-in, "D…" added in the dashboard) */
  id?: string;
  type?: string;
  /** a dashboard product set up to work like this built-in product */
  basedOn?: string;
  /** choices this product doesn't offer */
  disabledOptions?: string[];
  /** what customers can make on it (data/design-kinds.ts); first = where the designer opens */
  designs?: DesignKind[];
}

/** starting choices, e.g. from the "Try it before you upload" section */
export interface EditorPreset {
  count?: number;
  layoutId?: string;
  orientation?: "portrait" | "landscape" | "square";
  gap?: "none" | "thin" | "wide";
  background?: string;
  /** open the Photos panel straight away */
  openPhotos?: boolean;
}

export interface EditorResult {
  designId: string;
  thumbnail: string;
  lowRes: boolean;
  sizeId: string;
  sizeLabel: string;
  unitPrice: number;
  unitMrp?: number;
  finishId?: Finish["id"];
  /** chosen product options, for the cart line ("Mug colour: Sky Blue") */
  optionsLabel?: string;
  quantity: number;
  /** the chosen option ids and the finished design, so the product page can show it in 3D */
  options?: Record<string, string>;
  art?: string;
  photoCount?: number;
  shape?: string;
}

const KIND_ICONS: Record<DesignKind, React.ComponentType<{ className?: string }>> = { photo: ImageIcon, collage: LayoutGrid, calendar: CalendarDays, message: QuoteIcon };

type Panel = "photos" | "layout" | "style" | "text" | "calendar" | "message";

const MAX_ZOOM = 4;
const HISTORY_LIMIT = 60;
const nowMs = () => Date.now();
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** sample photos shown in empty spaces until the shopper adds their own (small, optimised copies) */
/** the live 3D preview (mugs), loaded only when opened */
const Viewer3D = dynamic(() => import("./Viewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#ECEAE7]">
      <p className="text-[13px] text-[#9CA3AF]">Building the 3D view...</p>
    </div>
  ),
});

/** the built-in products: anything else was added in the dashboard */
const BUILT_IN = new Set(builtInProducts.map((p) => p.slug));

const SAMPLE_PHOTOS = samplePhotos(8).map(
  // through the site's image loader: the Cloudinary copy (resized), or the file in public/ when not synced
  (src) => cloudinaryLoader({ src, width: 640, quality: 70 }),
);

const BACKGROUNDS = [
  { value: "#ffffff", label: "White" },
  { value: "#f6f1e9", label: "Cream" },
  { value: "#e3eff9", label: "Baby blue" },
  { value: "#1d3557", label: "Navy" },
  { value: "#111111", label: "Black" },
];

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    // images from another site (Cloudinary) must allow cross-origin use, or the design canvas can't be exported
    if (/^https?:/.test(url)) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image"));
    img.src = url;
  });
}

/** how many photos a product can take: its own count, or a small collage for single-photo products */
function photoRange(product: EditorProduct) {
  const n = product.slots.length;
  const kinds = product.designs ?? [];
  // a single photo (or a calendar's photo) can be chosen even on a collage product, when it's offered
  const single = kinds.includes("photo") || kinds.includes("calendar");
  const max = n > 1 ? Math.max(n, 16) : profileOf(product).maxPhotos;
  return { min: n > 1 && !single ? 2 : 1, max: kinds.includes("collage") ? Math.max(max, 4) : max };
}

/** keep a product's ready-made text (a name slip's name, class…) when an older saved design has none */
function withStartTexts(d: DesignState, fresh: DesignState): DesignState {
  const start = fresh.texts.filter((t) => t.id.startsWith("start-"));
  if (!start.length || d.texts.some((t) => t.id.startsWith("start-"))) return d;
  return { ...d, texts: [...start, ...d.texts], background: d.background ?? fresh.background, decor: d.decor ?? fresh.decor };
}

const profileOf = (p: EditorProduct) =>
  profileFor({ slug: p.slug, category: p.category, personalisation: { photoSlots: p.slots, allowText: p.allowText, mockup: p.mockup }, view3d: p.view3d, type: p.type, basedOn: p.basedOn, disabledOptions: p.disabledOptions });

export default function Editor({
  product,
  sizeId: startSizeId,
  finishId: startFinishId,
  quantity: startQty,
  quoteFor,
  shape,
  initial,
  preset,
  startOptions,
  onClose,
  onSave,
}: {
  product: EditorProduct;
  sizeId: string;
  finishId?: Finish["id"];
  quantity: number;
  /** price for a size + finish + quantity (from the product page's pricing rules) */
  quoteFor: (sizeId: string, finishId: Finish["id"] | undefined, qty: number) => Quote;
  shape: PrintShape;
  initial?: StoredDesign;
  preset?: EditorPreset;
  /** options already chosen on the product page (e.g. the mug colour) */
  startOptions?: Record<string, string>;
  onClose: () => void;
  onSave: (r: EditorResult) => void;
}) {
  const range = photoRange(product);
  const profile = profileOf(product);
  const [opts, setOpts] = useState<Record<string, string>>(() => ({ ...defaultOptions(profile), ...startOptions, ...initial?.design.options }));
  const optSum = optionsSummary(profile, opts);
  // frame mockups take the chosen frame / edge colour (gradient swatches map to a flat tone)
  const frameColour = (() => {
    const g = profile.options.find((x) => x.id === "frame" || x.id === "edge");
    const c = g?.choices.find((x) => x.id === (opts[g.id] ?? g.defaultId));
    if (!c?.hex) return undefined;
    return c.hex.startsWith("#") ? c.hex : c.id === "gold" ? "#C9A13B" : "#B9BEC4";
  })();

  /* ── size, finish, quantity (step 2; the product page's choices are the starting point) ── */
  // wall prints: each finish has its own sizes and prices (data/finishes.ts)
  const finishes = hasFinishes(product);
  const [finishId, setFinishId] = useState<Finish["id"] | undefined>(startFinishId ?? (finishes ? defaultFinish(product.mockup) : undefined));
  const finishData = finishes ? getFinish(finishId) : undefined;
  const sizeList = finishData?.sizes ?? product.sizes;
  const [sizeId, setSizeId] = useState(() => {
    if (!finishes) return startSizeId;
    const fd = getFinish(startFinishId ?? defaultFinish(product.mockup))!;
    return fd.sizes.some((x) => x.id === startSizeId) ? startSizeId : fd.defaultSizeId;
  });
  const size = sizeList.find((x) => x.id === sizeId) ?? sizeList[0];
  const widthIn = size.widthIn;
  const heightIn = size.heightIn;
  const sizeLabel = size.label;
  const [qty, setQty] = useState(startQty);
  const quoteOf = (id: string, q: number): Quote => {
    if (!finishData) {
      // product options (mug colour, extra pages…) add to the unit price
      const b = quoteFor(id, undefined, 1);
      const unit = b.unit + optSum.delta;
      const l = linePrice(unit, q);
      return { unit, mrp: b.mrp ? b.mrp + optSum.delta : undefined, total: l.total, pct: l.pct };
    }
    const sz = finishData.sizes.find((x) => x.id === id) ?? finishData.sizes[0];
    const l = linePrice(sz.price, q);
    return { unit: sz.price, mrp: sz.mrp && sz.mrp > sz.price ? sz.mrp : undefined, total: l.total, pct: l.pct };
  };
  const quote = quoteOf(size.id, qty);
  const fromPrice = Math.min(...sizeList.map((x) => quoteOf(x.id, 1).unit));
  /** changing finish keeps the size if that finish offers it, otherwise selects its default */
  const chooseFinish = (id: Finish["id"]) => {
    const fd = getFinish(id)!;
    setFinishId(id);
    if (!fd.sizes.some((x) => x.id === size.id)) setSizeId(fd.defaultSizeId);
  };

  /* ── design state with undo / redo ── */
  const [design, setDesign] = useState<DesignState>(() => {
    const startCount = product.slots.length > 1 ? product.slots.length : (profileOf(product).startPhotos ?? product.slots.length);
    // some products start with ready-made text to fill in (a name slip's name, class, roll no…)
    const pf = profileOf(product);
    const startTexts = (pf.startTexts ?? []).map((t, i) => ({ text: t.text, fontId: t.fontId, color: t.color, size: t.size, x: t.x, y: t.y, align: t.align, id: `start-${i}` }));
    const base: DesignState = { shape, landscape: false, slots: Array.from({ length: startCount }, emptySlot), texts: startTexts, background: pf.startBackground, decor: pf.startDecor };
    if (!initial && preset) {
      const r = photoRange(product);
      const n = Math.max(r.min, Math.min(r.max, preset.count ?? product.slots.length));
      const naturalLandscape = widthIn > heightIn;
      const o = shape === "rectangle" ? preset.orientation : undefined;
      return {
        ...base,
        slots: Array.from({ length: n }, emptySlot),
        layoutId: preset.layoutId,
        gap: preset.gap,
        background: preset.background,
        square: o === "square",
        landscape: o === "landscape" ? !naturalLandscape : o === "portrait" ? naturalLandscape : false,
      };
    }
    if (!initial) {
      // the designer opens on the product's first design kind (collage: 4 photos, message: words)
      const first = product.designs?.[0];
      if (first === "collage" && startCount < 2) return { ...base, slots: Array.from({ length: Math.min(4, photoRange(product).max) }, emptySlot) };
      if (first === "message") return { ...base, kind: "message", message: startMessage() };
      if (first === "calendar") {
        const now = new Date();
        return { ...base, slots: [emptySlot()], calendar: { month: now.getMonth(), year: now.getFullYear(), place: "bottom" } };
      }
      return base;
    }
    return withStartTexts({ ...base, ...initial.design, shape, slots: initial.design.slots.length ? initial.design.slots : base.slots }, base);
  });
  const hist = useRef({ past: [] as DesignState[], future: [] as DesignState[], stable: design, skip: false, timer: 0 });
  const [histSize, setHistSize] = useState({ past: 0, future: 0 });
  const syncHistSize = () => setHistSize({ past: hist.current.past.length, future: hist.current.future.length });

  // record a history step once a burst of changes (a drag, a slider) settles
  useEffect(() => {
    const h = hist.current;
    if (h.skip) {
      h.skip = false;
      h.stable = design;
      return;
    }
    if (design === h.stable) return;
    window.clearTimeout(h.timer);
    h.timer = window.setTimeout(() => {
      h.past.push(h.stable);
      if (h.past.length > HISTORY_LIMIT) h.past.shift();
      h.future = [];
      h.stable = design;
      syncHistSize();
    }, 350);
    return () => window.clearTimeout(h.timer);
  }, [design]);

  const flushHistory = () => {
    const h = hist.current;
    window.clearTimeout(h.timer);
    if (design !== h.stable) {
      h.past.push(h.stable);
      h.future = [];
      h.stable = design;
    }
  };
  const undo = () => {
    flushHistory();
    const h = hist.current;
    const prev = h.past.pop();
    if (!prev) return syncHistSize();
    h.future.push(design);
    h.skip = true;
    setDesign(prev);
    syncHistSize();
  };
  const redo = () => {
    const h = hist.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(design);
    h.skip = true;
    setDesign(next);
    syncHistSize();
  };

  const [photos, setPhotos] = useState<Map<string, EditorPhoto>>(new Map());
  const [samples, setSamples] = useState<HTMLImageElement[]>([]);
  // products added in the dashboard show their own photos (each in its own space) before the shopper adds theirs
  const ownSamples = useMemo(() => (!BUILT_IN.has(product.slug) && product.images?.length ? product.images : null), [product]);
  const [activeSlot, setActiveSlot] = useState(0);
  const [activeText, setActiveText] = useState<string | undefined>();
  const [step, setStep] = useState<"design" | "review">("design");
  const [panel, setPanel] = useState<Panel | null>(preset?.openPhotos ? "photos" : null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const [suggestIdx, setSuggestIdx] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 320, h: 320 });

  /* ── geometry: orientation → layout → border / title band / gaps → final photo slots ── */
  const count = design.slots.length;
  const baseSpec = { widthIn, heightIn, shape: design.shape, slots: product.slots, mockup: product.mockup };
  const dims = printDims(baseSpec, !!design.landscape, !!design.square);
  const aspect = dims.w / dims.h;
  const layouts = useMemo(
    // the product's own photo spaces: a collage, or one photo that sits beside printed text (name slips)
    () => layoutsFor(count, aspect, count === product.slots.length && (product.slots.length > 1 || product.slots[0].w < 0.99 || product.slots[0].h < 0.99) ? product.slots : undefined),
    [count, aspect, product.slots],
  );
  const layout: Layout = layouts.find((l) => l.id === design.layoutId) ?? layouts[0];
  const gap: GapSize = design.gap ?? (count > 1 ? "thin" : "none");
  const border: BorderSize = design.border ?? "none";
  const band = product.allowText ? titleBandHeight(design.title) : 0;
  // what the customer can make here (photo, collage, calendar, message) and what they're making now
  const kinds: DesignKind[] = product.designs?.length ? product.designs : ["photo"];
  const isMessage = design.kind === "message";
  // "one photo" is one per side on products that start that way (a mug's left and right side)
  const singleCount = product.slots.length <= 1 && (profile.startPhotos ?? 1) > 1 ? profile.startPhotos! : 1;
  const kind: DesignKind = isMessage ? "message" : design.calendar && kinds.includes("calendar") ? "calendar" : count > singleCount ? "collage" : "photo";
  const calendarOffered = kinds.includes("calendar");
  const calendarFits = calendarShape(design.shape);
  const calOn = calendarOffered && calendarFits && design.calendar && !isMessage ? design.calendar : undefined;
  const calBand = calendarBandHeight(calOn, aspect);
  const slots = useMemo(
    () =>
      isMessage
        ? []
        : frameSlots(layout.cells, aspect, {
        gap,
        border,
        band,
        bandAt: design.title?.place ?? "bottom",
        calendar: calBand && calOn ? { h: calBand, at: calOn.place } : undefined,
      }),
    [isMessage, layout, aspect, gap, border, band, design.title?.place, calBand, calOn],
  );
  const spec: PrintSpec = useMemo(
    () => ({ widthIn, heightIn, shape: design.shape, slots, mockup: product.mockup }),
    [widthIn, heightIn, design.shape, slots, product.mockup],
  );
  // mugs open with an empty "Add photo" box for each side instead of sample photos, and a live 3D preview
  const isMug = profile.model3d === "mug";
  // products with a 3D model (or a wall finish) get the live 3D preview while you design
  const has3d = profile.views.includes("3d");
  const [view3d, setView3d] = useState(false);
  const showSamples = photos.size === 0 && samples.length > 0 && !isMug && !isMessage;
  // orientation choices only where the print can be hung or stood either way
  // products with a fixed build (wallets, calendars, clocks, bottles…) have no orientation to choose
  const fixedBuild = !!profile.model3d && !["frame", "acrylic", "canvas"].includes(profile.model3d);
  const orientable = !fixedBuild && design.shape === "rectangle" && widthIn !== heightIn && ["frame", "canvas", "acrylic", "plain", "card", "album", "cushion", "lamp"].includes(product.mockup);
  const naturalLandscape = widthIn > heightIn;
  const orientation = design.square || dims.w === dims.h ? "Square" : dims.w > dims.h ? "Landscape" : "Portrait";

  /* ── restore photos from a saved design ── */
  useEffect(() => {
    if (!initial) return;
    let cancelled = false;
    (async () => {
      const map = new Map<string, EditorPhoto>();
      for (const p of initial.photos) {
        const url = URL.createObjectURL(p.blob);
        const img = await loadImage(url);
        map.set(p.id, { ...p, url, img });
      }
      if (!cancelled) setPhotos(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [initial]);

  /* ── sample photos so the design is visible before uploading ── */
  useEffect(() => {
    if (initial) return;
    let live = true;
    // a product added in the dashboard opens with its own photos, in its own layout
    Promise.allSettled((ownSamples ?? SAMPLE_PHOTOS).map(loadImage)).then((r) => {
      if (live) setSamples(r.flatMap((x) => (x.status === "fulfilled" ? [x.value] : [])));
    });
    return () => {
      live = false;
    };
  }, [initial, ownSamples]);

  /* ── unfinished design: autosaved below, offered back next time ("Resume design?") ── */
  const draftId = `draft:${product.slug}`;
  const fresh = !initial && !preset;
  const [draft, setDraft] = useState<StoredDesign>();
  useEffect(() => {
    if (!fresh) return;
    let live = true;
    loadDesign(draftId)
      .then((d) => {
        if (live && d?.photos.length) setDraft(d);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [fresh, draftId]);

  /* ── one-time tip pointing at the next step ── */
  const [tipSeen, setTipSeen] = useState(() => {
    try {
      return localStorage.getItem("hg-tip-size-finish") === "1";
    } catch {
      return true;
    }
  });
  const dismissTip = () => {
    setTipSeen(true);
    try {
      localStorage.setItem("hg-tip-size-finish", "1");
    } catch {}
  };

  /* ── fonts must be loaded before canvas can use them ── */
  useEffect(() => {
    Promise.all(editorFonts.map((f) => document.fonts.load(fontStr(f, 40)))).then(() => setFontsReady((n) => n + 1));
  }, []);

  /* ── modal behaviour: lock scroll, Escape closes a panel or the editor, undo/redo keys ── */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  const panelRef = useRef(panel);
  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  useEffect(() => {
    panelRef.current = panel;
    undoRef.current = undo;
    redoRef.current = redo;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (panelRef.current) setPanel(null);
        else onClose();
      }
      const typing = (e.target as HTMLElement)?.closest("input, textarea");
      if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redoRef.current();
        else undoRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* ── size the stage to its container ── */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const maxW = Math.min(640, entry.contentRect.width);
      const maxH = Math.min(640, Math.max(80, entry.contentRect.height));
      let w = maxW;
      let h = w / aspect;
      if (h > maxH) {
        h = maxH;
        w = h * aspect;
      }
      setStage({ w: Math.floor(w), h: Math.floor(h) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspect, step]);

  /* ── draw ── */
  const renderArt = useCallback(
    (longSide: number, withSamples = false) => {
      const c = document.createElement("canvas");
      c.width = aspect >= 1 ? longSide : Math.round(longSide * aspect);
      c.height = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
      renderDesign(c.getContext("2d")!, c.width, c.height, spec, design, photos, { fonts: editorFonts, samples: withSamples ? samples : undefined, samplesInOrder: !!ownSamples });
      return c;
    },
    [aspect, spec, design, photos, samples, ownSamples],
  );

  /* ── mugs: the design wrapped on a 3D mug while you edit (sample photos until you add yours) ── */
  const art3d = useMemo(
    () => (step === "design" && view3d && has3d ? renderArt(2048, photos.size === 0).toDataURL("image/jpeg", 0.95) : ""),
    // fontsReady: re-render once the title fonts arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, view3d, has3d, renderArt, photos.size, fontsReady],
  );
  const mugCols = mugColours(profile, opts);
  // the 2D mug picture: the chosen colours, with the first photo (left half of the wrap) facing you
  const mugView = useMemo(
    () => (isMug ? { tint: mugCols.tint, body: mugCols.body, faceU: count >= 2 ? 0.25 : 0.5 } : undefined),
    [isMug, mugCols.tint, mugCols.body, count],
  );

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || step !== "design") return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = stage.w * dpr;
    c.height = stage.h * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderDesign(ctx, stage.w, stage.h, spec, design, photos, {
      guides: true,
      activeSlot: activeText || showSamples ? undefined : activeSlot,
      activeText,
      fonts: editorFonts,
      samples: showSamples ? samples : undefined,
      samplesInOrder: !!ownSamples,
    });
  }, [stage, spec, design, photos, activeSlot, activeText, step, fontsReady, showSamples, samples, ownSamples]);

  useEffect(() => {
    const c = previewRef.current;
    if (!c || step !== "review") return;
    const art = renderArt(900);
    const S = c.clientWidth || 360;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = S * dpr;
    c.height = S * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMockup(ctx, S, product.mockup, art, design.shape, frameColour, mugView);
  }, [step, renderArt, product.mockup, design.shape, fontsReady, frameColour, mugView]);

  /* ── step 2: the design as an image, for the wall and 3D views ── */
  const artUrl = useMemo(
    // 2048px, near-lossless: sharp at full viewer size on retina screens (2048 is a safe texture size on every GPU)
    () => (step === "review" ? renderArt(2048).toDataURL("image/jpeg", 0.97) : ""),
    // fontsReady: re-render once the title fonts arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, renderArt, fontsReady],
  );
  const setOrientation = (o: Orientation) =>
    setDesign((d) => ({ ...d, square: o === "Square", landscape: o === "Landscape" ? !naturalLandscape : o === "Portrait" ? naturalLandscape : false }));

  /* ── design edits ── */
  const updateSlot = (i: number, patch: Partial<DesignState["slots"][number]>) =>
    setDesign((d) => ({
      ...d,
      slots: d.slots.map((s, j) => {
        if (j !== i) return s;
        // the customer moved, zoomed or changed fill/fit: their choice replaces the automatic start,
        // which carries over as their starting position (so the photo doesn't jump)
        const adjusted = "offsetX" in patch || "offsetY" in patch || "zoom" in patch || "fit" in patch;
        if (!adjusted || "auto" in patch || !s.auto) return { ...s, ...patch };
        const start = "offsetY" in patch ? {} : { offsetY: s.offsetY + startOffsetY(i, s) };
        return { ...s, ...start, ...patch, auto: false };
      }),
    }));
  /** the automatic start of a not-yet-adjusted photo, as an offset (see autoOffsetY) */
  const startOffsetY = (i: number, s: DesignState["slots"][number]) => {
    const ph = s.photoId ? photos.get(s.photoId) : undefined;
    const sl = spec.slots[i];
    return ph && sl ? autoOffsetY(ph, s, slotRect(sl, aspect * 1000, 1000)) : 0;
  };
  const updateText = (id: string, patch: Partial<TextLayer>) =>
    setDesign((d) => ({ ...d, texts: d.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  const setTitle = (patch: Partial<DesignTitle>) =>
    setDesign((d) => ({ ...d, title: { text: "", sub: "", fontId: "elegant", place: "bottom", ...d.title, ...patch } }));
  /** turns the printed calendar on (this month), changes it, or takes it off (null) */
  const setCalendar = (patch: Partial<DesignCalendar> | null) =>
    setDesign((d) => {
      if (!patch) {
        const { calendar: _off, ...rest } = d;
        void _off;
        return rest;
      }
      const now = new Date();
      const next: DesignCalendar = { month: now.getMonth(), year: now.getFullYear(), place: "bottom", ...d.calendar, ...patch };
      // a marked 31st can't stay on a 30-day month
      const days = new Date(next.year, next.month + 1, 0).getDate();
      if (next.markDay && next.markDay > days) delete next.markDay;
      return { ...d, calendar: next };
    });

  /** switch what they're making: one photo, a collage, a calendar or a message (photos already added stay) */
  const chooseKind = (k: DesignKind) => {
    setDesign((d) => {
      const { kind: _k, calendar: _c, ...rest } = d;
      void _k;
      void _c;
      if (k === "message") return { ...d, kind: "message", message: d.message ?? startMessage() };
      if (k === "collage") return setCount(d.slots.length > singleCount ? d.slots.length : Math.min(4, range.max), rest);
      if (k === "photo") return setCount(singleCount, rest);
      const one = setCount(1, rest);
      const now = new Date();
      return { ...one, calendar: d.calendar ?? { month: now.getMonth(), year: now.getFullYear(), place: "bottom" } };
    });
    setActiveSlot(0);
    setActiveText(undefined);
    setView3d(false);
    setPanel(k === "message" ? "message" : k === "calendar" ? "calendar" : k === "collage" ? "layout" : "photos");
  };
  const setMessage = (patch: Partial<MessageArt>) => setDesign((d) => ({ ...d, message: { ...startMessage(), ...d.message, ...patch } }));

  /** change the number of photos, keeping the photos already placed */
  const setCount = (n: number, d = design): DesignState => {
    const next = Math.max(range.min, Math.min(range.max, n));
    const cur = d.slots;
    const slotsNext = next > cur.length ? [...cur, ...Array.from({ length: next - cur.length }, emptySlot)] : cur.slice(0, next);
    return { ...d, slots: slotsNext, layoutId: d.layoutId };
  };

  const shufflePhotos = (d: DesignState): DesignState => {
    const ids = d.slots.map((s) => s.photoId);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return { ...d, slots: d.slots.map((s, i) => ({ ...emptySlot(), photoId: ids[i] })) };
  };

  const shuffleAll = () => {
    const others = layouts.filter((l) => l.id !== layout.id);
    const pick = others[Math.floor(Math.random() * others.length)] ?? layout;
    setDesign((d) => shufflePhotos({ ...d, layoutId: pick.id }));
  };

  const bestPhotoBig = () => {
    const placed = design.slots.map((s, i) => ({ i, p: s.photoId ? photos.get(s.photoId) : undefined })).filter((x) => x.p);
    if (!placed.length) return;
    const best = placed.reduce((a, b) => (b.p!.width * b.p!.height > a.p!.width * a.p!.height ? b : a));
    // an even grid has no big space, so switch to a layout that has one
    const allEqual = layout.cells.every((c) => Math.abs(c.w * c.h - layout.cells[0].w * layout.cells[0].h) < 1e-6);
    const target = allEqual ? (layouts.find((l) => l.id === (aspect < 0.95 ? "big-moment" : "hero-stack")) ?? layouts.find((l) => l.id === "hero-stack") ?? layout) : layout;
    const big = largestCell(target.cells);
    setDesign((d) => {
      const s = [...d.slots];
      [s[big], s[best.i]] = [{ ...emptySlot(), photoId: s[best.i].photoId }, { ...emptySlot(), photoId: s[big].photoId }];
      return { ...d, layoutId: target.id, slots: s };
    });
  };

  const suggestTitle = () => {
    const [text, sub] = TITLE_SUGGESTIONS[suggestIdx % TITLE_SUGGESTIONS.length];
    setSuggestIdx((n) => n + 1);
    setTitle({ text, sub: sub || String(new Date().getFullYear()) });
  };

  /* ── photos ── */
  const addFiles = async (files: FileList | File[]) => {
    setError(undefined);
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) {
      setError("Please choose image files (JPG, PNG or WebP).");
      return;
    }
    const added: EditorPhoto[] = [];
    for (const file of list.slice(0, 25)) {
      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} is over 25 MB. Please choose a smaller file.`);
        continue;
      }
      try {
        const url = URL.createObjectURL(file);
        const img = await loadImage(url);
        added.push({ id: uid("ph"), name: file.name, width: img.naturalWidth, height: img.naturalHeight, blob: file, url, img });
      } catch {
        setError(`We couldn't open ${file.name}. HEIC photos may need converting to JPG first.`);
      }
    }
    if (!added.length) return;
    setPhotos((prev) => {
      const next = new Map(prev);
      added.forEach((p) => next.set(p.id, p));
      return next;
    });
    setDesign((d0) => {
      // grow the collage to fit the new photos (within the product's range)
      const empty = d0.slots.filter((s) => !s.photoId).length;
      const d = added.length > empty ? setCount(d0.slots.length + (added.length - empty), d0) : d0;
      const s = [...d.slots];
      let k = 0;
      const order = [activeSlot, ...s.map((_, i) => i).filter((i) => i !== activeSlot)].filter((i) => i < s.length);
      for (const i of order) {
        if (k >= added.length) break;
        if (!s[i].photoId) s[i] = { ...emptySlot(), photoId: added[k++].id };
      }
      if (k === 0) s[Math.min(activeSlot, s.length - 1)] = { ...emptySlot(), photoId: added[0].id };
      return { ...d, slots: s };
    });
    setActiveText(undefined);
  };

  /* ── pointer interaction on the stage ── */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ kind: "slot" | "text"; id: string | number; startX: number; startY: number; ox: number; oy: number; pinch?: number; zoom?: number } | null>(
    null,
  );
  const toLocal = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = toLocal(e);
    pointers.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (pointers.current.size === 2 && drag.current?.kind === "slot") {
      const [a, b] = [...pointers.current.values()];
      drag.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
      drag.current.zoom = design.slots[drag.current.id as number].zoom;
      return;
    }
    const ctx = canvasRef.current!.getContext("2d")!;
    for (let k = design.texts.length - 1; k >= 0; k--) {
      const t = design.texts[k];
      const b = textBounds(ctx, t, stage.w, stage.h, editorFonts);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        setActiveText(t.id);
        drag.current = { kind: "text", id: t.id, startX: p.x, startY: p.y, ox: t.x, oy: t.y };
        return;
      }
    }
    // a message design has no photos: a tap opens its words
    if (isMessage) {
      setPanel("message");
      return;
    }
    const idx = slots.findIndex((s) => {
      const r = slotRect(s, stage.w, stage.h);
      return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    });
    if (idx >= 0) {
      setActiveSlot(idx);
      setActiveText(undefined);
      const st = design.slots[idx];
      if (!st.photoId) {
        setPanel("photos");
        fileRef.current?.click();
        return;
      }
      // the Photos panel opens on release if this was a click (opening it now would resize the stage mid-drag)
      drag.current = { kind: "slot", id: idx, startX: p.x, startY: p.y, ox: st.offsetX, oy: st.offsetY + startOffsetY(idx, st) };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId) || !drag.current) return;
    const p = toLocal(e);
    pointers.current.set(e.pointerId, p);
    const d = drag.current;
    if (d.kind === "slot" && d.pinch && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      updateSlot(d.id as number, { zoom: clamp((d.zoom ?? 1) * (dist / d.pinch), 1, MAX_ZOOM) });
      return;
    }
    if (d.kind === "slot") {
      const r = slotRect(slots[d.id as number], stage.w, stage.h);
      updateSlot(d.id as number, { offsetX: clamp(d.ox + (p.x - d.startX) / r.w, -1.5, 1.5), offsetY: clamp(d.oy + (p.y - d.startY) / r.h, -1.5, 1.5) });
    } else {
      updateText(d.id as string, { x: clamp(d.ox + (p.x - d.startX) / stage.w, 0, 1), y: clamp(d.oy + (p.y - d.startY) / stage.h, 0, 1) });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    // dropping a photo onto another photo swaps them (and undoes the pan from the drag)
    if (d?.kind === "slot" && !d.pinch && pointers.current.size === 1) {
      const p = toLocal(e);
      if (Math.hypot(p.x - d.startX, p.y - d.startY) < 6) setPanel("photos");
      const target = slots.findIndex((sl) => {
        const r = slotRect(sl, stage.w, stage.h);
        return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      });
      const from = d.id as number;
      if (target >= 0 && target !== from) {
        setDesign((ds) => {
          const sl = [...ds.slots];
          const a = sl[from].photoId;
          sl[from] = { ...emptySlot(), photoId: sl[target].photoId };
          sl[target] = { ...emptySlot(), photoId: a };
          return { ...ds, slots: sl };
        });
        setActiveSlot(target);
      }
    }
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) drag.current = null;
  };

  // wheel to zoom (needs a non-passive listener)
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      if (activeText) return;
      e.preventDefault();
      setDesign((d) => ({
        ...d,
        slots: d.slots.map((s, i) => (i === activeSlot && s.photoId ? { ...s, zoom: clamp(s.zoom * (e.deltaY < 0 ? 1.08 : 0.92), 1, MAX_ZOOM) } : s)),
      }));
    };
    c.addEventListener("wheel", onWheel, { passive: false });
    return () => c.removeEventListener("wheel", onWheel);
  }, [activeSlot, activeText, step]);

  const onStageKey = (e: React.KeyboardEvent) => {
    const stepPx = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-stepPx, 0], ArrowRight: [stepPx, 0], ArrowUp: [0, -stepPx], ArrowDown: [0, stepPx] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      if (activeText) {
        const t = design.texts.find((x) => x.id === activeText);
        if (t) updateText(t.id, { x: clamp(t.x + dx, 0, 1), y: clamp(t.y + dy, 0, 1) });
      } else {
        const s = design.slots[activeSlot];
        updateSlot(activeSlot, { offsetX: clamp(s.offsetX + dx * 2, -1.5, 1.5), offsetY: clamp(s.offsetY + startOffsetY(activeSlot, s) + dy * 2, -1.5, 1.5) });
      }
    } else if ((e.key === "+" || e.key === "=") && !activeText) {
      updateSlot(activeSlot, { zoom: clamp(design.slots[activeSlot].zoom * 1.1, 1, MAX_ZOOM) });
    } else if (e.key === "-" && !activeText) {
      updateSlot(activeSlot, { zoom: clamp(design.slots[activeSlot].zoom / 1.1, 1, MAX_ZOOM) });
    } else if ((e.key === "Delete" || e.key === "Backspace") && activeText) {
      setDesign((d) => ({ ...d, texts: d.texts.filter((t) => t.id !== activeText) }));
      setActiveText(undefined);
    } else if (e.key === "Tab" && !e.shiftKey && count > 1 && !activeText && activeSlot < count - 1) {
      e.preventDefault();
      setActiveSlot(activeSlot + 1);
    }
  };

  /* ── quality ── */
  const dpis = isMessage ? [] : design.slots.map((s, i) => slotDpi(s.photoId ? photos.get(s.photoId) : undefined, slots[i], s, dims.w, dims.h));
  const qualities = dpis.map(qualityOf);
  const anyLow = qualities.includes("low");
  const emptyCount = isMessage ? 0 : design.slots.filter((s) => !s.photoId).length;
  // ready to move on: a photo placed, or (message designs) some words written
  const hasAnyPhoto = isMessage ? !!(design.message?.message.trim() || design.message?.heading.trim()) : emptyCount < count;
  const placedCount = count - emptyCount;
  const allSharp = placedCount > 0 && qualities.every((q, i) => !design.slots[i].photoId || q === "good");
  const slot = design.slots[activeSlot];
  const photoList = [...photos.values()];
  const waiting = photoList.filter((p) => !design.slots.some((s) => s.photoId === p.id)).length;

  /* ── save ── */
  const handleSave = async () => {
    setError(undefined);
    if (!hasAnyPhoto) {
      setError(isMessage ? "Write your message to continue." : "Add at least one photo to continue.");
      return;
    }
    if (emptyCount > 0 && !confirmEmpty) {
      setConfirmEmpty(true);
      return;
    }
    setSaving(true);
    try {
      const art = renderArt(720);
      const thumbCanvas = document.createElement("canvas");
      thumbCanvas.width = thumbCanvas.height = 240;
      drawMockup(thumbCanvas.getContext("2d")!, 240, product.mockup, art, design.shape, frameColour, mugView);
      const thumbnail = thumbCanvas.toDataURL("image/jpeg", 0.8);
      const used = new Set(isMessage ? [] : (design.slots.map((s) => s.photoId).filter(Boolean) as string[]));
      const id = initial?.id ?? uid("ds");
      await saveDesign({
        id,
        productSlug: product.slug,
        design: { ...design, layoutId: layout.id, options: opts },
        photos: [...photos.values()].filter((p) => used.has(p.id)).map(({ id, name, width, height, blob }) => ({ id, name, width, height, blob })),
        thumbnail,
        updatedAt: nowMs(),
      });
      if (!initial) deleteDesign(draftId).catch(() => {});
      onSave({
        designId: id,
        thumbnail,
        lowRes: anyLow,
        sizeId: size.id,
        sizeLabel,
        unitPrice: quote.unit,
        unitMrp: quote.mrp,
        finishId,
        optionsLabel: optSum.label || undefined,
        quantity: qty,
        options: opts,
        art: renderArt(1600).toDataURL("image/jpeg", 0.92),
        photoCount: isMessage ? 0 : count,
        shape: design.shape,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong saving your design.");
      setSaving(false);
    }
  };

  /* ── autosave the unfinished design (not while the resume question is open) ── */
  useEffect(() => {
    if (initial || draft || saving || photos.size === 0) return;
    const t = window.setTimeout(() => {
      saveDesign({
        id: draftId,
        productSlug: product.slug,
        design: { ...design, layoutId: layout.id },
        photos: [...photos.values()].map(({ id, name, width, height, blob }) => ({ id, name, width, height, blob })),
        thumbnail: "",
        updatedAt: nowMs(),
      }).catch(() => {});
    }, 800);
    return () => window.clearTimeout(t);
  }, [design, photos, initial, draft, saving, draftId, product.slug, layout.id]);

  const resumeDraft = async () => {
    const d = draft;
    if (!d) return;
    setDraft(undefined);
    const map = new Map<string, EditorPhoto>();
    for (const p of d.photos) {
      const url = URL.createObjectURL(p.blob);
      try {
        map.set(p.id, { ...p, url, img: await loadImage(url) });
      } catch {}
    }
    setPhotos(map);
    hist.current.skip = true;
    setDesign((cur) => withStartTexts({ ...cur, ...d.design, shape: cur.shape }, cur));
    setActiveSlot(0);
  };
  const startFresh = () => {
    setDraft(undefined);
    deleteDesign(draftId).catch(() => {});
  };

  /* ── swipe beside the frame (or the arrows) to try every layout ── */
  const [layoutFlash, setLayoutFlash] = useState<string>();
  const flashTimer = useRef(0);
  const cycleLayout = (dir: 1 | -1) => {
    if (layouts.length < 2) return;
    const i = layouts.findIndex((l) => l.id === layout.id);
    const next = layouts[(i + dir + layouts.length) % layouts.length];
    setDesign((d) => ({ ...d, layoutId: next.id }));
    setLayoutFlash(`${next.name} · ${layouts.indexOf(next) + 1} of ${layouts.length}`);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setLayoutFlash(undefined), 1400);
  };
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const onStageAreaDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // the frame itself is for moving photos; swiping works on the space around it
    if ((e.target as HTMLElement).closest("canvas, button")) return;
    swipeStart.current = { x: e.clientX, y: e.clientY };
  };
  const onStageAreaUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = swipeStart.current;
    swipeStart.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) cycleLayout(dx < 0 ? 1 : -1);
  };

  const primary = () => {
    if (step === "review") return void handleSave();
    if (!hasAnyPhoto) {
      if (isMessage) return void setPanel("message");
      setPanel("photos");
      fileRef.current?.click();
      return;
    }
    setPanel(null);
    setStep("review");
  };

  // the tools follow what they're making: a message has its words instead of photos and layouts
  const tools: { id: Panel; label: string; Icon: React.ComponentType<{ className?: string }> }[] = isMessage
    ? [
        { id: "message", label: "Message", Icon: QuoteIcon },
        ...(profile.tools.style || kinds.length > 1 ? [{ id: "style" as Panel, label: "Style", Icon: SlidersHorizontal }] : []),
      ]
    : [
        { id: "photos", label: "Photos", Icon: ImageIcon },
        ...(profile.tools.layout || kinds.includes("collage") ? [{ id: "layout" as Panel, label: "Layout", Icon: LayoutGrid }] : []),
        ...(profile.tools.style || kinds.length > 1 ? [{ id: "style" as Panel, label: "Style", Icon: SlidersHorizontal }] : []),
        ...(kind === "calendar" ? [{ id: "calendar" as Panel, label: "Calendar", Icon: CalendarDays }] : []),
        ...(product.allowText ? [{ id: "text" as Panel, label: "Text", Icon: Type }] : []),
      ];

  const ctaLabel = step === "review" ? (saving ? "Saving…" : initial ? "Update cart" : "Add to cart") : hasAnyPhoto ? `Next: ${profile.stepTitle}` : isMessage ? "Write your message" : "Add your photos";
  const segBtn = (on: boolean) =>
    cn("px-3 py-1.5 text-sm font-semibold transition-colors first:rounded-l-lg last:rounded-r-lg", on ? "bg-brand-100 text-brand-900 ring-1 ring-inset ring-brand-300" : "text-ink hover:bg-surface");

  return (
    <div className={cn("fixed inset-0 z-[80] flex flex-col", step === "review" ? "bg-white" : "bg-[#f7f9fc]")} role="dialog" aria-modal="true" aria-labelledby="editor-title" ref={dialogRef}>
      {draft && (
        <div className="absolute inset-0 z-[5] flex items-center justify-center bg-[#111827]/45 p-4 backdrop-blur-[2px]">
          <div role="alertdialog" aria-modal="true" aria-labelledby="resume-title" aria-describedby="resume-desc" className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#EAF4FD] text-[#1E88E5]">
              <History className="size-6" aria-hidden="true" />
            </span>
            <h3 id="resume-title" className="mt-4 text-xl font-bold">
              Resume design?
            </h3>
            <p id="resume-desc" className="mt-1.5 text-sm text-muted">
              You left a design here with {draft.photos.length} {draft.photos.length === 1 ? "photo" : "photos"}. Pick up where you stopped, or start again.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={startFresh} className="h-12 rounded-xl border border-line font-semibold hover:bg-surface">
                Start fresh
              </button>
              <button type="button" onClick={resumeDraft} autoFocus className="h-12 rounded-xl bg-[#1E88E5] font-semibold text-white hover:brightness-95">
                Resume design
              </button>
            </div>
          </div>
        </div>
      )}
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
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* top bar: close/back · undo · redo — step — shuffle */}
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (step === "review" ? setStep("design") : onClose())}
            className="flex size-10 items-center justify-center rounded-xl border border-line bg-white hover:bg-surface"
            aria-label={step === "review" ? "Back to design" : "Close the editor without saving"}
          >
            {step === "review" ? <ArrowLeft className="size-5" aria-hidden="true" /> : <X className="size-5" aria-hidden="true" />}
          </button>
          {step === "design" && (
            <>
              <button type="button" onClick={undo} disabled={!histSize.past} className="flex size-10 items-center justify-center rounded-xl border border-line bg-white hover:bg-surface disabled:opacity-35" aria-label="Undo">
                <Undo2 className="size-[18px]" aria-hidden="true" />
              </button>
              <button type="button" onClick={redo} disabled={!histSize.future} className="flex size-10 items-center justify-center rounded-xl border border-line bg-white hover:bg-surface disabled:opacity-35" aria-label="Redo">
                <Redo2 className="size-[18px]" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">Step {step === "design" ? 1 : 2} of 2</p>
          <h2 id="editor-title" className="text-base font-bold sm:text-lg">
            {step === "design" ? "Design" : profile.stepTitle}
          </h2>
        </div>
        <div className="flex justify-end">
          {step === "design" && count > 1 && (
            <button type="button" onClick={shuffleAll} className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-semibold hover:bg-surface">
              <Shuffle className="size-4" aria-hidden="true" /> <span className="max-sm:sr-only">Shuffle</span>
            </button>
          )}
        </div>
      </header>

      {step === "design" ? (
        <>
          {/* stage */}
          <div
            className={cn("relative min-h-0 flex-1", dragOver && "ring-4 ring-inset ring-brand-300")}
            onPointerDown={onStageAreaDown}
            onPointerUp={onStageAreaUp}
            onPointerCancel={() => (swipeStart.current = null)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
            }}
          >
            <div ref={stageRef} className={cn("absolute inset-x-4 sm:inset-x-20 flex items-center justify-center", has3d ? "top-16" : "top-3", view3d && "invisible", panel ? "bottom-3" : showSamples ? "bottom-8" : hasAnyPhoto ? "bottom-[4.25rem]" : "bottom-3")}>
              <div className="relative" style={{ width: stage.w, height: stage.h }}>
              <canvas
                ref={canvasRef}
                style={{ width: stage.w, height: stage.h, touchAction: "none" }}
                className="cursor-grab bg-white shadow-[0_24px_60px_-24px_rgba(29,53,87,0.45)] active:cursor-grabbing"
                tabIndex={0}
                role="img"
                aria-label={`Design for ${product.name}, ${sizeLabel}. ${showSamples ? "Showing sample photos." : activeText ? "Text selected." : `Photo ${activeSlot + 1} of ${count} selected.`} Drag to reposition, arrow keys to nudge, plus and minus to zoom.`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onStageKey}
              />
              {/* mugs: a dashed "Add photo" box over every empty photo space, one per side of the mug */}
              {isMug &&
                !isMessage &&
                slots.map((sl, i) => {
                  if (design.slots[i]?.photoId) return null;
                  const r = slotRect(sl, stage.w, stage.h);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setActiveSlot(i);
                        setActiveText(undefined);
                        fileRef.current?.click();
                      }}
                      className="group absolute flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-300 bg-brand-50 text-center transition-colors hover:border-brand hover:bg-brand-50"
                      style={{ left: r.x + 3, top: r.y + 3, width: r.w - 6, height: r.h - 6 }}
                    >
                      <span className="flex size-9 items-center justify-center rounded-full bg-brand text-white shadow-soft transition-transform group-hover:scale-105 sm:size-11">
                        <Plus className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-bold text-brand-900 sm:text-[15px]">Add photo {slots.length > 1 ? i + 1 : ""}</span>
                      {slots.length === 2 && <span className="text-[11px] text-muted sm:text-xs">{i === 0 ? "Left side of the mug" : "Right side of the mug"}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* switch between the flat print and the 3D model */}
            {has3d && (
              <div className="absolute inset-x-0 top-3 z-10 flex justify-center">
                <div className="flex rounded-full bg-white p-1 shadow-soft ring-1 ring-line" role="tablist" aria-label="Preview">
                  {[
                    { on: !view3d, label: "Design", Icon: ImageIcon, set: false },
                    { on: view3d, label: isMug ? "3D mug" : "3D view", Icon: Box, set: true },
                  ].map(({ on, label, Icon, set }) => (
                    <button
                      key={label}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => {
                        setView3d(set);
                        if (set) setPanel(null);
                      }}
                      className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors", on ? "bg-brand text-white" : "text-ink hover:bg-surface")}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {has3d && view3d && art3d && (
              <div className="absolute inset-x-4 bottom-3 top-16 overflow-hidden rounded-2xl sm:inset-x-20" role="img" aria-label="Your design in 3D. Drag to turn it.">
                <Viewer3D art={art3d} {...viewerLook(profile, opts, finishes ? finishId : undefined)} shape={design.shape} slots={slots} phone={profile.id === "phone" ? sizeId : undefined} sides={count} w={+dims.w.toFixed(1)} h={+dims.h.toFixed(1)} />
              </div>
            )}
            {layouts.length > 1 && !isMessage && !panel && !view3d && (
              <>
                <button
                  type="button"
                  onClick={() => cycleLayout(-1)}
                  className="absolute left-3 top-1/2 flex size-11 max-sm:hidden -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-ink shadow-soft backdrop-blur hover:bg-white sm:left-6"
                  aria-label="Previous layout"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleLayout(1)}
                  className="absolute right-3 top-1/2 flex size-11 max-sm:hidden -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/90 text-ink shadow-soft backdrop-blur hover:bg-white sm:right-6"
                  aria-label="Next layout"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}
            <p
              aria-live="polite"
              className={cn(
                "pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-[#111827]/80 px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity duration-200",
                layoutFlash ? "opacity-100" : "opacity-0",
              )}
            >
              {layoutFlash}
            </p>
            {!showSamples && !isMessage && hasAnyPhoto && !panel && !view3d && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.5">
                {allSharp && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-900 shadow-soft ring-1 ring-line">
                    <Sparkles className="size-3.5 text-brand" aria-hidden="true" /> Your {placedCount === 1 ? "photo already looks" : "photos already look"} great
                  </span>
                )}
                <p className="text-center text-[11px] text-muted">{count > 1 ? "Click a photo to adjust it, or drag one onto another to swap" : "Click your photo to adjust it"}</p>
              </div>
            )}
            {showSamples && !panel && (
              <p className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                Sample photos · yours replace them{layouts.length > 1 ? " · swipe beside the frame for more layouts" : ""}
              </p>
            )}
          </div>

          {/* panel + dock */}
          <div className="mx-auto w-full max-w-[1000px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
            {panel && (
              <section aria-labelledby="panel-title" className="mb-2 max-h-[44dvh] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-white p-3.5 shadow-[0_18px_50px_-30px_rgba(29,53,87,0.5)] sm:mb-3 sm:p-5 [@media(max-height:760px)]:max-h-[36dvh]">
                <div className="mb-2.5 flex items-center justify-between gap-3 sm:mb-3">
                  <h3 id="panel-title" className="text-base font-bold sm:text-lg">
                    {panel === "photos" ? "Your photos" : panel === "layout" ? "Layout" : panel === "style" ? "Style" : panel === "calendar" ? "Calendar" : panel === "message" ? "Your message" : profile.startTexts?.some((t) => t.field) ? "Slip details" : "Text on the frame"}
                  </h3>
                  <button type="button" onClick={() => setPanel(null)} className="flex size-9 items-center justify-center rounded-full border border-line hover:bg-surface" aria-label="Close panel">
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>

                {panel === "photos" && (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className={cn(
                        "flex w-full rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/60 hover:bg-brand-50",
                        photoList.length ? "items-center gap-3 p-2.5 text-left" : "flex-col items-center gap-2 p-4 text-center sm:p-5",
                      )}
                    >
                      <span className={cn("flex shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white", photoList.length ? "size-9" : "size-11")}>
                        <Upload className="size-5" aria-hidden="true" />
                      </span>
                      <span className={cn("font-bold", photoList.length > 0 && "text-sm")}>{photoList.length ? "Add more photos" : "Add your photos"}</span>
                      <span className={cn("text-xs text-muted", photoList.length > 0 && "max-sm:hidden")}>
                        {range.max > 1 ? `Choose ${range.min} to ${range.max}` : "Choose one photo"}. {showSamples ? "They replace the sample photos." : ""} JPG, PNG or WebP, or drag them onto the design.
                      </span>
                    </button>

                    {photoList.length > 0 && (
                      <ul className="flex flex-wrap gap-2" aria-label="Your photos. Choose one to place it in the selected space.">
                        {photoList.map((p) => {
                          const inUse = design.slots.some((s) => s.photoId === p.id);
                          return (
                            <li key={p.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveText(undefined);
                                  updateSlot(activeSlot, { ...emptySlot(), photoId: p.id });
                                }}
                                className={cn("relative block size-14 overflow-hidden rounded-lg border-2", slot?.photoId === p.id ? "border-brand-500" : "border-transparent")}
                                aria-label={`Use ${p.name} in photo ${activeSlot + 1}`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={p.url} alt="" className="h-full w-full object-cover object-top" />
                                {inUse && (
                                  <span className="absolute bottom-0.5 right-0.5 rounded-full bg-brand p-0.5 text-white">
                                    <Check className="size-3" aria-hidden="true" />
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {slot?.photoId && !activeText && (
                      <div className="space-y-3 rounded-2xl bg-surface/60 p-3">
                        <p className="text-sm font-bold">
                          Photo {activeSlot + 1}
                          <span className="ml-1 font-normal text-muted">· drag it on the design to reposition</span>
                        </p>
                        <Slider label="Zoom" min={1} max={MAX_ZOOM} step={0.01} value={slot.zoom} display={`${Math.round(slot.zoom * 100)}%`} onChange={(v) => updateSlot(activeSlot, { zoom: v })} icons={[Minus, Plus]} />
                        <Slider label="Rotate" min={-180} max={180} step={1} value={slot.rotation} display={`${slot.rotation}°`} onChange={(v) => updateSlot(activeSlot, { rotation: v })} icons={[RotateCcw, RotateCw]} />
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold">Show</span>
                          <div role="radiogroup" aria-label="How the photo sits in its space" className="flex rounded-full bg-white p-0.5 ring-1 ring-line">
                            {(
                              [
                                [false, "Fill"],
                                [true, "Fit"],
                              ] as const
                            ).map(([fit, label]) => (
                              <button
                                key={label}
                                type="button"
                                role="radio"
                                aria-checked={!!slot.fit === fit}
                                onClick={() => updateSlot(activeSlot, { fit, zoom: 1, offsetX: 0, offsetY: 0 })}
                                className={cn("rounded-full px-3.5 py-1 text-xs font-semibold transition-colors", !!slot.fit === fit ? "bg-brand text-white" : "text-muted hover:text-ink")}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <p className="-mt-1 text-[11px] text-muted">{slot.fit ? "The whole photo shows; the background fills the rest." : "The photo fills the space; edges may be cropped."}</p>
                        <Slider label="Brightness" min={50} max={150} step={1} value={slot.brightness ?? 100} display={`${slot.brightness ?? 100}%`} onChange={(v) => updateSlot(activeSlot, { brightness: Math.round(v) })} icons={[Minus, Plus]} />
                        <Slider label="Contrast" min={50} max={150} step={1} value={slot.contrast ?? 100} display={`${slot.contrast ?? 100}%`} onChange={(v) => updateSlot(activeSlot, { contrast: Math.round(v) })} icons={[Minus, Plus]} />
                        <Slider label="Saturation" min={0} max={200} step={1} value={slot.saturation ?? 100} display={`${slot.saturation ?? 100}%`} onChange={(v) => updateSlot(activeSlot, { saturation: Math.round(v) })} icons={[Minus, Plus]} />
                        <div className="flex flex-wrap gap-2">
                          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => updateSlot(activeSlot, { rotation: ((slot.rotation + 90 + 180) % 360) - 180 })}>
                            <RotateCw className="size-4" aria-hidden="true" /> Rotate 90°
                          </button>
                          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => updateSlot(activeSlot, { zoom: 1, rotation: 0, offsetX: 0, offsetY: 0, brightness: 100, contrast: 100, saturation: 100, fit: false })}>
                            Reset
                          </button>
                          <button type="button" className="btn-ghost px-3 py-1.5 text-xs text-sale" onClick={() => updateSlot(activeSlot, emptySlot())}>
                            <Trash2 className="size-4" aria-hidden="true" /> Remove
                          </button>
                        </div>
                        <QualityNote dpi={dpis[activeSlot]} />
                      </div>
                    )}
                    {error && (
                      <p role="alert" className="text-sm text-sale">
                        {error}
                      </p>
                    )}
                  </div>
                )}

                {panel === "layout" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {range.max > range.min ? (
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => setDesign((d) => setCount(d.slots.length - 1, d))} disabled={count <= range.min} className="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface disabled:opacity-35" aria-label="One photo fewer">
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="min-w-[2ch] text-center text-3xl font-bold tabular-nums" aria-live="polite">
                            {count}
                          </span>
                          <button type="button" onClick={() => setDesign((d) => setCount(d.slots.length + 1, d))} disabled={count >= range.max} className="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface disabled:opacity-35" aria-label="One photo more">
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="text-sm text-muted">{count === 1 ? "photo" : "photos"}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted">{count === 1 ? "1 photo" : `${count} photos`}</span>
                      )}
                      {orientable && (
                        <div className="flex rounded-lg border border-line" role="group" aria-label="Shape">
                          {[
                            { id: "portrait", label: "Portrait", on: orientation === "Portrait", set: { landscape: naturalLandscape, square: false } },
                            { id: "landscape", label: "Landscape", on: orientation === "Landscape", set: { landscape: !naturalLandscape, square: false } },
                            { id: "square", label: "Square", on: orientation === "Square", set: { landscape: false, square: true } },
                          ].map((o) => (
                            <button key={o.id} type="button" aria-pressed={o.on} onClick={() => setDesign((d) => ({ ...d, ...o.set }))} className={segBtn(o.on)}>
                              {o.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {count > 1 && (
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setDesign((d) => shufflePhotos(d))} disabled={!hasAnyPhoto} className="btn-outline px-3 py-1.5 text-sm disabled:opacity-40">
                          <Shuffle className="size-4" aria-hidden="true" /> Rearrange
                        </button>
                        <button type="button" onClick={bestPhotoBig} disabled={!hasAnyPhoto} className="btn-outline px-3 py-1.5 text-sm disabled:opacity-40">
                          <Star className="size-4" aria-hidden="true" /> Best photo big
                        </button>
                      </div>
                    )}

                    <ul className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1" aria-label="Layouts">
                      {layouts.map((l) => (
                        <li key={l.id} className="shrink-0">
                          <button type="button" onClick={() => setDesign((d) => ({ ...d, layoutId: l.id }))} aria-pressed={l.id === layout.id} className="group flex w-[92px] flex-col items-center gap-1.5">
                            <span className={cn("flex h-[76px] w-full items-center justify-center rounded-xl border-2 bg-white", l.id === layout.id ? "border-brand-500" : "border-line group-hover:border-brand-300")}>
                              <LayoutThumb layout={l} aspect={aspect} active={l.id === layout.id} />
                            </span>
                            <span className={cn("text-xs font-semibold", l.id === layout.id ? "text-brand" : "text-ink")}>{l.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted">
                      {layouts.length} {layouts.length === 1 ? "layout" : "layouts"} for {count} {count === 1 ? "photo" : "photos"}.
                      {waiting > 0 ? ` + brings in one of ${waiting} waiting.` : ""} Tap a photo on the design to crop it.
                    </p>
                  </div>
                )}

                {panel === "style" && (
                  <div className="grid gap-5 sm:grid-cols-[auto_auto_1fr]">
                    {count > 1 && (
                      <fieldset>
                        <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Gaps</legend>
                        <div className="flex rounded-lg border border-line">
                          {(["none", "thin", "wide"] as const).map((g) => (
                            <button key={g} type="button" aria-pressed={gap === g} onClick={() => setDesign((d) => ({ ...d, gap: g }))} className={segBtn(gap === g)}>
                              {g[0].toUpperCase() + g.slice(1)}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    <fieldset className={cn(isMessage && "hidden")}>
                      <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Border</legend>
                      <div className="flex rounded-lg border border-line">
                        {(["none", "slim", "wide"] as const).map((b) => (
                          <button key={b} type="button" aria-pressed={border === b} onClick={() => setDesign((d) => ({ ...d, border: b }))} className={segBtn(border === b)}>
                            {b[0].toUpperCase() + b.slice(1)}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Background</legend>
                      <div className="flex flex-wrap items-center gap-2">
                        {BACKGROUNDS.map((b) => {
                          const on = (design.background ?? "#ffffff") === b.value;
                          return (
                            <button
                              key={b.value}
                              type="button"
                              aria-pressed={on}
                              aria-label={b.label}
                              onClick={() => setDesign((d) => ({ ...d, background: b.value }))}
                              className={cn("size-9 rounded-full border", on ? "ring-2 ring-brand-500 ring-offset-2" : "border-line")}
                              style={{ background: b.value }}
                            />
                          );
                        })}
                        <label className="relative size-9 cursor-pointer overflow-hidden rounded-full border border-line bg-[conic-gradient(#f87171,#facc15,#4ade80,#60a5fa,#c084fc,#f87171)]" title="Custom colour">
                          <span className="sr-only">Custom colour</span>
                          <input type="color" value={design.background ?? "#ffffff"} onChange={(e) => setDesign((d) => ({ ...d, background: e.target.value }))} className="absolute inset-0 cursor-pointer opacity-0" />
                        </label>
                      </div>
                    </fieldset>
                    <p className="text-xs text-muted sm:col-span-3">The background colour shows behind your title and in the gaps and the border.</p>
                  </div>
                )}

                {panel === "text" && profile.startTexts?.some((t) => t.field) && (
                  // ready-made lines to fill in (a name slip): one box per line; empty shows the blank line
                  <div className="grid gap-3 sm:grid-cols-2">
                    {profile.startTexts.map((st, i) => {
                      if (!st.field) return null;
                      const { label, prefix, blank } = st.field;
                      const layer = design.texts.find((t) => t.id === `start-${i}`);
                      if (!layer) return null;
                      const raw = layer.text.startsWith(prefix) ? layer.text.slice(prefix.length) : layer.text;
                      const value = raw === blank ? "" : raw;
                      return (
                        <label key={i} className={cn("block", i === 0 && "sm:col-span-2")}>
                          <span className="mb-1 block text-sm font-bold">{label}</span>
                          <input
                            className="input"
                            maxLength={i === 0 ? 24 : 28}
                            placeholder={i === 0 ? "e.g. Aarav Sharma" : "Leave empty to write by hand"}
                            value={value}
                            onChange={(e) => updateText(layer.id, { text: prefix + (e.target.value || blank) })}
                          />
                        </label>
                      );
                    })}
                  </div>
                )}

                {panel === "text" && !profile.startTexts?.some((t) => t.field) && (
                  <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Title</span>
                        <input className="input" maxLength={40} placeholder="e.g. Our first year" value={design.title?.text ?? ""} onChange={(e) => setTitle({ text: e.target.value })} />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                          Second line <span className="font-normal normal-case tracking-normal">optional</span>
                        </span>
                        <input className="input" maxLength={40} placeholder="e.g. 2026 or a date" value={design.title?.sub ?? ""} onChange={(e) => setTitle({ sub: e.target.value })} />
                      </label>
                    </div>
                    <div className="space-y-3">
                      <fieldset>
                        <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Font</legend>
                        <div className="grid grid-cols-6 gap-1.5">
                          {editorFonts.map((f) => {
                            const on = (design.title?.fontId ?? "elegant") === f.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => setTitle({ fontId: f.id })}
                                className={cn("flex flex-col items-center rounded-lg border px-1.5 py-1.5", on ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-300")}
                              >
                                <span className={cn("text-xl leading-none", f.className, f.style === "italic" && "italic")}>Aa</span>
                                <span className="mt-1 text-[10px] text-muted">{f.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Place</span>
                          <div className="flex rounded-lg border border-line">
                            {(["top", "bottom"] as const).map((pl) => {
                              const on = (design.title?.place ?? "bottom") === pl;
                              return (
                                <button key={pl} type="button" aria-pressed={on} onClick={() => setTitle({ place: pl })} className={segBtn(on)}>
                                  {pl === "top" ? "Top" : "Bottom"}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <button type="button" onClick={suggestTitle} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand ring-1 ring-brand-200 hover:bg-brand-100">
                          <Sparkles className="size-4" aria-hidden="true" /> Suggest a title
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-muted lg:col-span-2">The photos make room for the title; the price stays the same.</p>
                  </div>
                )}

                {panel === "calendar" &&
                  (!design.calendar ? (
                    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-muted">Print a month calendar under your photos, with a heart on the day that matters: a birthday, an anniversary, the day you met.</p>
                      <button type="button" onClick={() => setCalendar({})} className="btn-primary shrink-0 gap-1.5 px-4 py-2 text-sm">
                        <CalendarDays className="size-4" aria-hidden="true" /> Add a calendar
                      </button>
                    </div>
                  ) : (
                    (() => {
                      const cal = design.calendar;
                      const first = new Date(cal.year, cal.month, 1).getDay();
                      const days = new Date(cal.year, cal.month + 1, 0).getDate();
                      const shift = (n: number) => {
                        const m = cal.month + n;
                        setCalendar({ month: ((m % 12) + 12) % 12, year: cal.year + Math.floor(m / 12) });
                      };
                      return (
                        <div className="grid gap-5 sm:grid-cols-[minmax(0,280px)_1fr]">
                          <div>
                            <div className="mb-2 flex items-center justify-between">
                              <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="flex size-9 items-center justify-center rounded-full border border-line hover:bg-surface">
                                <ChevronLeft className="size-4" aria-hidden="true" />
                              </button>
                              <span className="text-base font-bold" aria-live="polite">
                                {monthLabel(cal.month)} {cal.year}
                              </span>
                              <button type="button" onClick={() => shift(1)} aria-label="Next month" className="flex size-9 items-center justify-center rounded-full border border-line hover:bg-surface">
                                <ChevronRight className="size-4" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted">
                              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                                <span key={i}>{d}</span>
                              ))}
                              {Array.from({ length: first }, (_, i) => (
                                <span key={`b${i}`} />
                              ))}
                              {Array.from({ length: days }, (_, i) => {
                                const d = i + 1;
                                const on = cal.markDay === d;
                                return (
                                  <button
                                    key={d}
                                    type="button"
                                    aria-pressed={on}
                                    aria-label={`${on ? "Unmark" : "Mark"} ${d} ${monthLabel(cal.month)}`}
                                    onClick={() => setCalendar({ markDay: on ? undefined : d })}
                                    className={cn("aspect-square rounded-lg text-sm font-semibold transition-colors", on ? "bg-[#e63946] text-white" : "text-ink hover:bg-brand-50")}
                                  >
                                    {d}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <p className="text-sm text-muted">{cal.markDay ? `${cal.markDay} ${monthLabel(cal.month)} is printed inside a heart. Tap it again to unmark.` : "Tap a date to print it inside a heart."}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Place</span>
                              <div className="flex rounded-lg border border-line">
                                {(["top", "bottom"] as const).map((pl) => (
                                  <button key={pl} type="button" aria-pressed={cal.place === pl} onClick={() => setCalendar({ place: pl })} className={segBtn(cal.place === pl)}>
                                    {pl === "top" ? "Top" : "Bottom"}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {!calendarFits && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">A calendar prints on square and rectangle shapes. Choose one of those to see it.</p>}
                            <p className="text-xs text-muted">The photos make room for the calendar; the price stays the same.</p>
                            <button type="button" onClick={() => setCalendar(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sale hover:underline">
                              <Trash2 className="size-4" aria-hidden="true" /> Remove calendar
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  ))}

                {panel === "message" && (
                  <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
                    <div className="space-y-3">
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                          Heading <span className="font-normal normal-case tracking-normal">optional</span>
                        </span>
                        <input className="input" maxLength={32} placeholder="e.g. Happy Birthday" value={design.message?.heading ?? ""} onChange={(e) => setMessage({ heading: e.target.value })} />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Message</span>
                        <textarea className="input min-h-[96px] py-2" maxLength={220} rows={4} placeholder="Your own words" value={design.message?.message ?? ""} onChange={(e) => setMessage({ message: e.target.value })} />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                          From <span className="font-normal normal-case tracking-normal">optional</span>
                        </span>
                        <input className="input" maxLength={32} placeholder="e.g. Love, Riya" value={design.message?.signoff ?? ""} onChange={(e) => setMessage({ signoff: e.target.value })} />
                      </label>
                    </div>
                    <div className="space-y-4">
                      <fieldset>
                        <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Ready-made words</legend>
                        <div className="flex flex-wrap gap-1.5">
                          {PANEL_QUOTES.map((q) => {
                            const on = design.message?.heading === q.heading && design.message?.message === q.message;
                            return (
                              <button key={q.heading} type="button" aria-pressed={on} onClick={() => setMessage({ heading: q.heading, message: q.message })} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold ring-1", on ? "bg-brand-50 text-brand ring-brand" : "bg-white text-ink ring-line hover:bg-surface")}>
                                {q.heading}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                      <fieldset>
                        <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Font</legend>
                        <div className="grid grid-cols-6 gap-1.5">
                          {editorFonts
                            .filter((f) => (MESSAGE_FONTS as readonly string[]).includes(f.id))
                            .map((f) => {
                              const on = (design.message?.font ?? "elegant") === f.id;
                              return (
                                <button key={f.id} type="button" aria-pressed={on} onClick={() => setMessage({ font: f.id })} className={cn("flex flex-col items-center rounded-lg border px-1.5 py-1.5", on ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-300")}>
                                  <span className={cn("text-xl leading-none", f.className, f.style === "italic" && "italic")}>Aa</span>
                                  <span className="mt-1 text-[10px] text-muted">{f.label}</span>
                                </button>
                              );
                            })}
                        </div>
                      </fieldset>
                      <fieldset>
                        <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Accent colour</legend>
                        <div className="flex flex-wrap gap-2">
                          {PANEL_ACCENTS.map((a) => {
                            const on = (design.message?.accent ?? PANEL_ACCENTS[0].value) === a.value;
                            return (
                              <button key={a.value} type="button" aria-pressed={on} aria-label={a.label} onClick={() => setMessage({ accent: a.value })} className={cn("flex size-8 items-center justify-center rounded-full", on && "ring-2 ring-brand-500 ring-offset-2")} style={{ background: a.value }}>
                                {on && <Check className="size-4 text-white" aria-hidden="true" />}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* what they're making: the same four choices as the Story Panel mug */}
            {kinds.length > 1 && (
              <div
                role="radiogroup"
                aria-label="What goes on it"
                // equal tiles that always fit the width: icon over name on phones, side by side from tablets, with the hint on wide screens
                className={cn("mx-auto mb-2 grid w-full gap-1.5 p-0.5 sm:gap-2", kinds.length < 4 ? "max-w-[560px]" : "max-w-[760px]", panel && "[@media(max-height:760px)]:hidden")}
                style={{ gridTemplateColumns: `repeat(${kinds.length}, minmax(0, 1fr))` }}
              >
                {kinds.map((k) => {
                  const on = kind === k;
                  const meta = DESIGN_KINDS.find((x) => x.id === k)!;
                  const Icon = KIND_ICONS[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      title={meta.text}
                      onClick={() => !on && chooseKind(k)}
                      className={cn(
                        "flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-center ring-1 transition-colors sm:flex-row sm:gap-2 sm:rounded-2xl sm:px-2.5 sm:py-2 lg:justify-start lg:px-3.5 lg:text-left",
                        on ? "bg-brand-50 ring-2 ring-brand" : "bg-white ring-line hover:bg-surface",
                      )}
                    >
                      <Icon className={cn("size-[18px] shrink-0", on ? "text-brand" : "text-muted")} aria-hidden="true" />
                      <span className="min-w-0 leading-tight">
                        <span className={cn("block truncate text-xs font-bold sm:text-sm", on ? "text-brand-900" : "text-ink")}>{meta.label}</span>
                        <span className="block truncate text-[11px] text-muted max-lg:hidden">{meta.text}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* dock: tools + price button */}
            <div className="flex flex-col gap-2 rounded-3xl border border-line bg-white p-2 shadow-[0_18px_50px_-30px_rgba(29,53,87,0.5)] sm:flex-row sm:items-center sm:gap-3 sm:p-2.5">
              <div className={cn("grid flex-1 sm:flex sm:justify-center sm:gap-2", tools.length > 4 ? "grid-cols-5" : "grid-cols-4")} role="toolbar" aria-label="Design tools">
                {tools.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={panel === id}
                    onClick={() => setPanel((p) => (p === id ? null : id))}
                    className={cn("flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors sm:min-w-[72px]", panel === id ? "text-brand" : "text-ink hover:bg-surface")}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    <span className={cn(panel === id && "underline decoration-2 underline-offset-4")}>{label}</span>
                  </button>
                ))}
              </div>
              <div className="relative">
                {hasAnyPhoto && !tipSeen && !panel && (
                  <div role="status" className="absolute bottom-full right-0 z-10 mb-3 w-[min(300px,calc(100vw-2rem))] rounded-2xl bg-[#111827] p-3.5 text-sm text-white shadow-xl">
                    <p>When it looks right, choose the size and finish next.</p>
                    <button type="button" onClick={dismissTip} className="mt-2 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#111827] hover:bg-[#EAF4FD]">
                      Got it
                    </button>
                    <span aria-hidden="true" className="absolute -bottom-1.5 right-10 size-3 rotate-45 bg-[#111827]" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (hasAnyPhoto && !tipSeen) dismissTip();
                    primary();
                  }}
                  className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl bg-[linear-gradient(90deg,#3A9BEF,#1E88E5)] px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(30,136,229,0.9)] transition-all hover:-translate-y-px hover:brightness-95 sm:h-14 sm:min-w-[300px]"
                >
                  <span>{ctaLabel}</span>
                  <span className="flex items-center gap-3">
                    <span className="h-6 w-px bg-white/30" aria-hidden="true" />
                    <span className="tabular-nums">from {formatINR(fromPrice)}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ── step 2: size & finish ── */
        <div className="min-h-0 flex-1 overflow-y-auto">
          <SizeFinishStep
            art={artUrl}
            rating={product.rating}
            reviewCount={product.reviewCount}
            about={{ slug: product.slug, name: product.name, short: product.shortDescription, popular: product.popular, newIn: product.newIn, description: product.description, highlights: product.highlights }}
            details={product.details && product.images ? { rows: product.details, images: product.images, name: product.name } : undefined}
            dispatchDays={product.dispatchDays}
            finishes={finishes}
            profile={profile}
            options={opts}
            onOption={(g, c) => setOpts((o) => ({ ...o, [g]: c }))}
            sizes={sizeList}
            sizeId={sizeId}
            onSize={setSizeId}
            finishId={finishId}
            onFinish={chooseFinish}
            orientation={orientation}
            orientations={finishes ? ["Portrait", "Landscape"] : orientable ? ["Portrait", "Landscape", "Square"] : []}
            onOrientation={setOrientation}
            printW={+dims.w.toFixed(1)}
            printH={+dims.h.toFixed(1)}
            photoCount={count}
            shape={design.shape}
            slots={slots}
            qty={qty}
            maxQty={product.maxQuantity}
            onQty={setQty}
            quote={quote}
            quoteFor={(id) => quoteOf(id, qty)}
            warnings={
              <>
                {anyLow && (
                  <LowResWarning
                    text={`Low resolution: ${qualities
                      .map((q, i) => (q === "low" ? (count > 1 ? `photo ${i + 1}` : "your photo") : null))
                      .filter(Boolean)
                      .join(", ")} may print blurry at ${sizeLabel}. Try a smaller size, or the original photo rather than a screenshot.`}
                  />
                )}
                {confirmEmpty && emptyCount > 0 && (
                  <p className="text-sm text-amber-800" role="status">
                    {emptyCount} photo {emptyCount === 1 ? "space is" : "spaces are"} still empty and will print blank. Tap again to add it anyway.
                  </p>
                )}
                {error && (
                  <p role="alert" className="text-sm text-sale">
                    {error}
                  </p>
                )}
              </>
            }
            saving={saving}
            ctaLabel={ctaLabel}
            onAdd={primary}
            onReEdit={() => setStep("design")}
            mockup={<canvas ref={previewRef} className={isMug ? "aspect-square h-full max-w-full" : "mx-auto aspect-square w-full max-w-[460px] rounded-2xl"} role="img" aria-label={`Preview of your design on the ${product.name}`} />}
          />
        </div>
      )}
    </div>
  );
}

/** a small picture of a layout's cells */
function LayoutThumb({ layout, aspect, active }: { layout: Layout; aspect: number; active: boolean }) {
  const H = 56;
  const W = Math.min(72, Math.max(34, H * aspect));
  const h = W / aspect > H ? H : W / aspect;
  const w = h * aspect;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {layout.cells.map((c, i) => (
        <rect key={i} x={c.x * w + 1.2} y={c.y * h + 1.2} width={Math.max(1, c.w * w - 2.4)} height={Math.max(1, c.h * h - 2.4)} rx={1.5} className={active ? "fill-brand-300" : "fill-[#d5dbe3]"} />
      ))}
    </svg>
  );
}

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  display,
  onChange,
  icons,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (v: number) => void;
  icons?: [React.ComponentType<{ className?: string }>, React.ComponentType<{ className?: string }>];
}) {
  const [L, R] = icons ?? [];
  const nudge = (dir: number) => onChange(clamp(value + dir * (max - min) * 0.05, min, max));
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-xs font-semibold">
        {label} <span className="font-normal text-muted">{display}</span>
      </span>
      <span className="flex items-center gap-2">
        {L && (
          <button type="button" onClick={() => nudge(-1)} className="rounded-full p-1 hover:bg-surface" aria-label={`Decrease ${label.toLowerCase()}`}>
            <L className="size-4" aria-hidden="true" />
          </button>
        )}
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-brand" />
        {R && (
          <button type="button" onClick={() => nudge(1)} className="rounded-full p-1 hover:bg-surface" aria-label={`Increase ${label.toLowerCase()}`}>
            <R className="size-4" aria-hidden="true" />
          </button>
        )}
      </span>
    </label>
  );
}

function QualityNote({ dpi }: { dpi?: number }) {
  const q = qualityOf(dpi);
  if (!q) return null;
  const map = {
    good: { cls: "text-success", text: "Great, this will print sharp." },
    ok: { cls: "text-amber-700", text: "OK, may look slightly soft up close." },
    low: { cls: "text-sale", text: "Too low, likely to print blurry." },
  } as const;
  return (
    <p className={cn("text-xs font-semibold", map[q].cls)}>
      Print quality: {map[q].text} <span className="font-normal text-muted">({dpi} px/inch)</span>
    </p>
  );
}
