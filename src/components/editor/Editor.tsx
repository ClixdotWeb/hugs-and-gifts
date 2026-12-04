"use client";

import {
  AlertTriangle,
  Check,
  ImagePlus,
  Minus,
  Move,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  RotateCw,
  Trash2,
  Type,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MockupKind, PhotoSlot, PrintShape } from "@/data/types";
import { saveDesign, type StoredDesign } from "@/lib/design-db";
import { cn } from "@/lib/format";
import { editorFonts, textColors } from "./fonts";
import { drawMockup, printDims, qualityOf, renderDesign, slotDpi, slotRect, textBounds } from "./render";
import { emptySlot, type DesignState, type EditorPhoto, type PrintSpec, type TextLayer } from "./types";

export interface EditorProduct {
  slug: string;
  name: string;
  slots: PhotoSlot[];
  allowText: boolean;
  mockup: MockupKind;
}

export interface EditorResult {
  designId: string;
  thumbnail: string;
  lowRes: boolean;
}

const MAX_ZOOM = 4;
const nowMs = () => Date.now();
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image"));
    img.src = url;
  });
}

export default function Editor({
  product,
  sizeLabel,
  widthIn,
  heightIn,
  shape,
  initial,
  onClose,
  onSave,
}: {
  product: EditorProduct;
  sizeLabel: string;
  widthIn: number;
  heightIn: number;
  shape: PrintShape;
  initial?: StoredDesign;
  onClose: () => void;
  onSave: (r: EditorResult) => void;
}) {
  const [design, setDesign] = useState<DesignState>(() => {
    const base: DesignState = { shape, landscape: false, slots: product.slots.map(() => emptySlot()), texts: [] };
    if (!initial) return base;
    return {
      ...base,
      ...initial.design,
      shape,
      slots: product.slots.map((_, i) => initial.design.slots[i] ?? emptySlot()),
    };
  });
  const [photos, setPhotos] = useState<Map<string, EditorPhoto>>(new Map());
  const [activeSlot, setActiveSlot] = useState(0);
  const [activeText, setActiveText] = useState<string | undefined>();
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 320, h: 320 });

  const spec: PrintSpec = useMemo(
    () => ({ widthIn, heightIn, shape: design.shape, slots: product.slots, mockup: product.mockup }),
    [widthIn, heightIn, design.shape, product.slots, product.mockup],
  );
  const dims = printDims(spec, !!design.landscape);
  const aspect = dims.w / dims.h;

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

  /* ── fonts must be loaded before canvas can use them ── */
  useEffect(() => {
    Promise.all(editorFonts.map((f) => document.fonts.load(`${f.weight} 40px ${f.family}`))).then(() => setFontsReady((n) => n + 1));
  }, []);

  /* ── modal behaviour: lock scroll, Escape closes, focus first control ── */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  /* ── size the stage to its container ── */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const maxW = Math.min(620, entry.contentRect.width);
      const maxH = Math.min(620, Math.max(200, entry.contentRect.height));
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
  }, [aspect]);

  /* ── draw ── */
  const renderArt = useCallback(
    (longSide: number) => {
      const c = document.createElement("canvas");
      c.width = aspect >= 1 ? longSide : Math.round(longSide * aspect);
      c.height = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
      renderDesign(c.getContext("2d")!, c.width, c.height, spec, design, photos, { fonts: editorFonts });
      return c;
    },
    [aspect, spec, design, photos],
  );

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || tab !== "edit") return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = stage.w * dpr;
    c.height = stage.h * dpr;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderDesign(ctx, stage.w, stage.h, spec, design, photos, {
      guides: true,
      activeSlot: activeText ? undefined : activeSlot,
      activeText,
      fonts: editorFonts,
    });
  }, [stage, spec, design, photos, activeSlot, activeText, tab, fontsReady]);

  useEffect(() => {
    const targets = [tab === "preview" ? previewRef.current : null, miniRef.current].filter(Boolean) as HTMLCanvasElement[];
    if (!targets.length) return;
    const art = renderArt(720);
    for (const c of targets) {
      const S = c.clientWidth || 300;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = S * dpr;
      c.height = S * dpr;
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMockup(ctx, S, product.mockup, art, design.shape);
    }
  }, [tab, renderArt, product.mockup, design.shape, fontsReady]);

  /* ── photos ── */
  const addFiles = async (files: FileList | File[]) => {
    setError(undefined);
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) {
      setError("Please choose image files (JPG, PNG or WebP).");
      return;
    }
    const added: EditorPhoto[] = [];
    for (const file of list.slice(0, 20)) {
      if (file.size > 25 * 1024 * 1024) {
        setError(`${file.name} is over 25 MB — please choose a smaller file.`);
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
    setDesign((d) => {
      const slots = [...d.slots];
      let k = 0;
      // fill the active slot first if empty, then the remaining empty slots
      const order = [activeSlot, ...slots.map((_, i) => i).filter((i) => i !== activeSlot)];
      for (const i of order) {
        if (k >= added.length) break;
        if (!slots[i].photoId) slots[i] = { ...emptySlot(), photoId: added[k++].id };
      }
      // if every slot was already full, replace the active slot's photo
      if (k === 0) slots[activeSlot] = { ...emptySlot(), photoId: added[0].id };
      return { ...d, slots };
    });
    setActiveText(undefined);
  };

  const updateSlot = (i: number, patch: Partial<DesignState["slots"][number]>) =>
    setDesign((d) => ({ ...d, slots: d.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const updateText = (id: string, patch: Partial<TextLayer>) =>
    setDesign((d) => ({ ...d, texts: d.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));

  const addText = () => {
    const t: TextLayer = { id: uid("tx"), text: "Your text here", fontId: "modern", color: "#ffffff", size: 0.08, x: 0.5, y: 0.86 };
    setDesign((d) => ({ ...d, texts: [...d.texts, t] }));
    setActiveText(t.id);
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
    const idx = product.slots.findIndex((s) => {
      const r = slotRect(s, stage.w, stage.h);
      return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    });
    if (idx >= 0) {
      setActiveSlot(idx);
      setActiveText(undefined);
      const st = design.slots[idx];
      if (!st.photoId) {
        fileRef.current?.click();
        return;
      }
      drag.current = { kind: "slot", id: idx, startX: p.x, startY: p.y, ox: st.offsetX, oy: st.offsetY };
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
      const r = slotRect(product.slots[d.id as number], stage.w, stage.h);
      updateSlot(d.id as number, { offsetX: clamp(d.ox + (p.x - d.startX) / r.w, -1.5, 1.5), offsetY: clamp(d.oy + (p.y - d.startY) / r.h, -1.5, 1.5) });
    } else {
      updateText(d.id as string, { x: clamp(d.ox + (p.x - d.startX) / stage.w, 0, 1), y: clamp(d.oy + (p.y - d.startY) / stage.h, 0, 1) });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
  }, [activeSlot, activeText, tab]);

  const onStageKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      if (activeText) {
        const t = design.texts.find((x) => x.id === activeText);
        if (t) updateText(t.id, { x: clamp(t.x + dx, 0, 1), y: clamp(t.y + dy, 0, 1) });
      } else {
        const s = design.slots[activeSlot];
        updateSlot(activeSlot, { offsetX: clamp(s.offsetX + dx * 2, -1.5, 1.5), offsetY: clamp(s.offsetY + dy * 2, -1.5, 1.5) });
      }
    } else if ((e.key === "+" || e.key === "=") && !activeText) {
      updateSlot(activeSlot, { zoom: clamp(design.slots[activeSlot].zoom * 1.1, 1, MAX_ZOOM) });
    } else if (e.key === "-" && !activeText) {
      updateSlot(activeSlot, { zoom: clamp(design.slots[activeSlot].zoom / 1.1, 1, MAX_ZOOM) });
    } else if ((e.key === "Delete" || e.key === "Backspace") && activeText) {
      setDesign((d) => ({ ...d, texts: d.texts.filter((t) => t.id !== activeText) }));
      setActiveText(undefined);
    } else if (e.key === "Tab" && !e.shiftKey && product.slots.length > 1 && !activeText && activeSlot < product.slots.length - 1) {
      e.preventDefault();
      setActiveSlot(activeSlot + 1);
    }
  };

  /* ── quality ── */
  const dpis = design.slots.map((s, i) => slotDpi(s.photoId ? photos.get(s.photoId) : undefined, product.slots[i], s, dims.w, dims.h));
  const qualities = dpis.map(qualityOf);
  const anyLow = qualities.includes("low");
  const emptyCount = design.slots.filter((s) => !s.photoId).length;
  const hasAnyPhoto = emptyCount < design.slots.length;

  const slot = design.slots[activeSlot];
  const text = design.texts.find((t) => t.id === activeText);

  /* ── save ── */
  const handleSave = async () => {
    setError(undefined);
    if (!hasAnyPhoto && design.texts.length === 0) {
      setError("Add at least one photo to continue.");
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
      drawMockup(thumbCanvas.getContext("2d")!, 240, product.mockup, art, design.shape);
      const thumbnail = thumbCanvas.toDataURL("image/jpeg", 0.8);
      const used = new Set(design.slots.map((s) => s.photoId).filter(Boolean) as string[]);
      const id = initial?.id ?? uid("ds");
      await saveDesign({
        id,
        productSlug: product.slug,
        design,
        photos: [...photos.values()].filter((p) => used.has(p.id)).map(({ id, name, width, height, blob }) => ({ id, name, width, height, blob })),
        thumbnail,
        updatedAt: nowMs(),
      });
      onSave({ designId: id, thumbnail, lowRes: anyLow });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong saving your design.");
      setSaving(false);
    }
  };

  const photoList = [...photos.values()];

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-white" role="dialog" aria-modal="true" aria-labelledby="editor-title" ref={dialogRef}>
      {/* hidden font samples make sure @font-face rules are present for the canvas */}
      <div aria-hidden="true" className="pointer-events-none absolute h-0 overflow-hidden opacity-0">
        {editorFonts.map((f) => (
          <span key={f.id} className={f.className}>
            Aa
          </span>
        ))}
      </div>

      <header className="flex items-center justify-between gap-3 border-b border-line px-3 py-2 sm:px-5">
        <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-surface" aria-label="Close editor without saving">
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 id="editor-title" className="truncate text-sm font-bold sm:text-base">
            Personalise: {product.name}
          </h2>
          <p className="text-xs text-muted">
            {sizeLabel} · {design.shape === "circle" ? "Round" : design.shape[0].toUpperCase() + design.shape.slice(1)}
          </p>
        </div>
        <div className="flex shrink-0 rounded-full bg-surface p-1 text-sm font-semibold" role="tablist" aria-label="Editor view">
          {(["edit", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("rounded-full px-3 py-1.5", tab === t ? "bg-white text-brand shadow" : "text-muted")}
            >
              {t === "edit" ? "Design" : "Preview"}
            </button>
          ))}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Stage */}
        <div
          className={cn("relative h-[42dvh] min-w-0 shrink-0 overflow-hidden bg-surface lg:h-auto lg:flex-1", dragOver && "ring-4 ring-inset ring-accent")}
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
          {/* while the upload tip shows, keep the design area clear of it */}
          <div
            ref={stageRef}
            className={cn("absolute inset-x-4 top-4 flex items-center justify-center", tab === "edit" && !hasAnyPhoto ? "bottom-11" : "bottom-4")}
          >
            {tab === "edit" ? (
              <canvas
                ref={canvasRef}
                style={{ width: stage.w, height: stage.h, touchAction: "none" }}
                className="cursor-grab rounded-sm shadow-lg active:cursor-grabbing"
                tabIndex={0}
                role="img"
                aria-label={`Design canvas. ${activeText ? "Text selected" : `Photo space ${activeSlot + 1} of ${product.slots.length} selected`}. Drag to reposition, arrow keys to nudge, plus and minus to zoom.`}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onStageKey}
              />
            ) : (
              <canvas ref={previewRef} className="aspect-square w-full max-w-[560px] rounded-2xl" role="img" aria-label={`Preview of your design on the ${product.name}`} />
            )}
          </div>
          {tab === "edit" && !hasAnyPhoto && (
            <p className="pointer-events-none absolute inset-x-0 bottom-3 px-4 text-center text-xs leading-snug text-muted">
              Tip: drop photos here, or tap a photo space to upload
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex min-h-0 w-full flex-1 flex-col border-t border-line lg:w-[380px] lg:flex-none lg:border-l lg:border-t-0">
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {/* live mockup (desktop) */}
            <div className="hidden lg:block">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Live preview</p>
              <canvas ref={miniRef} className="aspect-square w-40 rounded-xl" aria-hidden="true" />
            </div>

            {/* photos */}
            <section aria-labelledby="ed-photos">
              <div className="mb-2 flex items-center justify-between">
                <h3 id="ed-photos" className="text-sm font-bold">
                  Photos {product.slots.length > 1 && <span className="font-normal text-muted">({product.slots.length - emptyCount}/{product.slots.length} filled)</span>}
                </h3>
                <button type="button" onClick={() => fileRef.current?.click()} className="btn-outline px-3 py-1.5 text-xs">
                  <Upload className="size-4" aria-hidden="true" /> Upload
                </button>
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
              </div>
              {photoList.length === 0 ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line p-5 text-sm text-muted hover:border-brand hover:text-brand"
                >
                  <ImagePlus className="size-7" aria-hidden="true" />
                  <span className="font-semibold">Add photos from your phone or computer</span>
                  <span className="text-xs">JPG, PNG or WebP · or drag and drop</span>
                </button>
              ) : (
                <>
                  <ul className="flex flex-wrap gap-2" aria-label="Your photos — choose one to place it in the selected space">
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
                            className={cn("relative block size-14 overflow-hidden rounded-lg border-2", slot?.photoId === p.id ? "border-accent" : "border-transparent")}
                            aria-label={`Use ${p.name} in photo space ${activeSlot + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.url} alt="" className="h-full w-full object-cover" />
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
                  {product.slots.length > 1 && (
                    <div className="mt-3">
                      <p className="mb-1 text-xs text-muted">Select a photo space to edit:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {product.slots.map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setActiveSlot(i);
                              setActiveText(undefined);
                            }}
                            aria-pressed={!activeText && activeSlot === i}
                            className={cn(
                              "flex size-8 items-center justify-center rounded-lg border text-xs font-bold",
                              !activeText && activeSlot === i ? "border-accent bg-accent-50 text-accent-700" : "border-line",
                              !design.slots[i].photoId && "border-dashed text-muted",
                            )}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              {error && (
                <p role="alert" className="mt-2 text-sm text-sale">
                  {error}
                </p>
              )}
            </section>

            {/* adjust selected photo */}
            {slot?.photoId && !activeText && (
              <section aria-labelledby="ed-adjust" className="space-y-3">
                <h3 id="ed-adjust" className="flex items-center gap-1.5 text-sm font-bold">
                  <Move className="size-4" aria-hidden="true" /> Crop &amp; position {product.slots.length > 1 && `· space ${activeSlot + 1}`}
                </h3>
                <p className="text-xs text-muted">Drag the photo to move it. Zoom in to crop tighter.</p>
                <Slider
                  label="Zoom"
                  min={1}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={slot.zoom}
                  display={`${Math.round(slot.zoom * 100)}%`}
                  onChange={(v) => updateSlot(activeSlot, { zoom: v })}
                  icons={[Minus, Plus]}
                />
                <Slider
                  label="Rotate"
                  min={-180}
                  max={180}
                  step={1}
                  value={slot.rotation}
                  display={`${slot.rotation}°`}
                  onChange={(v) => updateSlot(activeSlot, { rotation: v })}
                  icons={[RotateCcw, RotateCw]}
                />
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => updateSlot(activeSlot, { rotation: ((slot.rotation + 90 + 180) % 360) - 180 })}>
                    <RotateCw className="size-4" aria-hidden="true" /> Rotate 90°
                  </button>
                  <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => updateSlot(activeSlot, { zoom: 1, rotation: 0, offsetX: 0, offsetY: 0 })}>
                    Reset
                  </button>
                  <button type="button" className="btn-ghost px-3 py-1.5 text-xs text-sale" onClick={() => updateSlot(activeSlot, emptySlot())}>
                    <Trash2 className="size-4" aria-hidden="true" /> Remove
                  </button>
                </div>
                <QualityNote dpi={dpis[activeSlot]} />
              </section>
            )}

            {/* shape / orientation */}
            {design.shape === "rectangle" && (
              <section aria-labelledby="ed-orient">
                <h3 id="ed-orient" className="mb-2 text-sm font-bold">
                  Orientation
                </h3>
                <div className="flex gap-2">
                  {[
                    { v: false, label: "Portrait", Icon: RectangleVertical },
                    { v: true, label: "Landscape", Icon: RectangleHorizontal },
                  ].map(({ v, label, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={!!design.landscape === v}
                      onClick={() => setDesign((d) => ({ ...d, landscape: v }))}
                      className={cn("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm", !!design.landscape === v ? "border-brand bg-brand-50 text-brand" : "border-line")}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* text */}
            {product.allowText && (
              <section aria-labelledby="ed-text" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 id="ed-text" className="text-sm font-bold">
                    Text
                  </h3>
                  <button type="button" onClick={addText} className="btn-outline px-3 py-1.5 text-xs">
                    <Type className="size-4" aria-hidden="true" /> Add text
                  </button>
                </div>
                {design.texts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {design.texts.map((t, i) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveText(t.id)}
                        aria-pressed={activeText === t.id}
                        className={cn("max-w-[10rem] truncate rounded-lg border px-2 py-1 text-xs", activeText === t.id ? "border-accent bg-accent-50" : "border-line")}
                      >
                        {t.text.split("\n")[0] || `Text ${i + 1}`}
                      </button>
                    ))}
                  </div>
                )}
                {text && (
                  <div className="space-y-3 rounded-xl border border-line p-3">
                    <label className="block">
                      <span className="label">Your text</span>
                      <textarea className="input" rows={2} maxLength={80} value={text.text} onChange={(e) => updateText(text.id, { text: e.target.value })} />
                    </label>
                    <fieldset>
                      <legend className="label">Font</legend>
                      <div className="flex flex-wrap gap-1.5">
                        {editorFonts.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => updateText(text.id, { fontId: f.id })}
                            aria-pressed={text.fontId === f.id}
                            className={cn("rounded-lg border px-2.5 py-1 text-base", f.className, text.fontId === f.id ? "border-brand bg-brand-50" : "border-line")}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <fieldset>
                      <legend className="label">Colour</legend>
                      <div className="flex flex-wrap gap-2">
                        {textColors.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => updateText(text.id, { color: c })}
                            aria-pressed={text.color === c}
                            aria-label={`Colour ${c}`}
                            className={cn("size-8 rounded-full border-2", text.color === c ? "border-accent ring-2 ring-accent/40" : "border-line")}
                            style={{ background: c }}
                          />
                        ))}
                      </div>
                    </fieldset>
                    <Slider label="Size" min={0.03} max={0.2} step={0.005} value={text.size} display={`${Math.round(text.size * 100)}`} onChange={(v) => updateText(text.id, { size: v })} />
                    <p className="text-xs text-muted">Drag the text on the design to move it.</p>
                    <button
                      type="button"
                      className="btn-ghost px-3 py-1.5 text-xs text-sale"
                      onClick={() => {
                        setDesign((d) => ({ ...d, texts: d.texts.filter((t) => t.id !== text.id) }));
                        setActiveText(undefined);
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" /> Delete text
                    </button>
                  </div>
                )}
              </section>
            )}

            {anyLow && (
              <div role="alert" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <p>
                  <strong>Low resolution:</strong>{" "}
                  {qualities
                    .map((q, i) => (q === "low" ? (product.slots.length > 1 ? `space ${i + 1}` : "your photo") : null))
                    .filter(Boolean)
                    .join(", ")}{" "}
                  may print blurry at {sizeLabel}. Try zooming out, a smaller size, or the original photo rather than a screenshot or WhatsApp copy.
                </p>
              </div>
            )}
          </div>

          <div className="border-t border-line p-3">
            {confirmEmpty && emptyCount > 0 && (
              <p className="mb-2 text-sm text-amber-800" role="status">
                {emptyCount} photo {emptyCount === 1 ? "space is" : "spaces are"} still empty and will print blank. Tap again to save anyway.
              </p>
            )}
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary w-full py-3 text-base">
              {saving ? "Saving…" : initial ? "Update design" : anyLow ? "Save anyway & add to cart" : "Save & add to cart"}
            </button>
          </div>
        </div>
      </div>
    </div>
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
    good: { cls: "text-success", text: "Great — this will print sharp." },
    ok: { cls: "text-amber-700", text: "OK — may look slightly soft up close." },
    low: { cls: "text-sale", text: "Too low — likely to print blurry." },
  } as const;
  return (
    <p className={cn("text-xs font-semibold", map[q].cls)}>
      Print quality: {map[q].text} <span className="font-normal text-muted">({dpi} px/inch)</span>
    </p>
  );
}
