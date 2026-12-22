"use client";

import { useEffect, useRef } from "react";
import { Maximize2, Move, RotateCcw, X } from "lucide-react";
import { autoCrop, drawCover, type PhotoCrop } from "./panel-mug";
import { cn } from "@/lib/format";

/**
 * Adjusting one photo in its space: drag it to move, zoom with the slider, or show the whole photo.
 * The preview has the same shape as the space on the product, so what you see is what's printed.
 */
export function PhotoAdjust({ img, aspect, crop, onChange, onClose }: { img: HTMLImageElement; aspect: number; crop?: PhotoCrop; onChange: (c: PhotoCrop | undefined) => void; onClose: () => void }) {
  const c = crop ?? autoCrop(img);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  // preview size: up to 300 wide or 300 tall, in the space's shape
  const W = aspect >= 1 ? 300 : Math.round(300 * aspect);
  const H = aspect >= 1 ? Math.round(300 / aspect) : 300;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = W * dpr;
    el.height = H * dpr;
    const ctx = el.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    drawCover(ctx, img, 0, 0, W, H, c);
  }, [img, W, H, c]);

  // how far the photo overflows its space, so a drag moves it exactly with the finger
  const overflow = () => {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * Math.max(1, c.zoom);
    return { x: img.naturalWidth * s - W, y: img.naturalHeight * s - H };
  };

  return (
    <div className="rounded-2xl bg-surface/70 p-3 ring-1 ring-line">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <Move className="size-4 text-brand" aria-hidden="true" /> Adjust photo
        </p>
        <button type="button" onClick={onClose} aria-label="Done adjusting" className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-white">
          Done <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <div className="flex justify-center">
        <canvas
          ref={canvas}
          style={{ width: W, height: H, touchAction: "none" }}
          className={cn("rounded-xl ring-1 ring-line", c.fit ? "cursor-default" : "cursor-grab active:cursor-grabbing")}
          aria-label="Drag to move the photo"
          onPointerDown={(e) => {
            if (c.fit) return;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, px: c.px, py: c.py };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const o = overflow();
            const clamp = (v: number) => Math.min(1, Math.max(0, v));
            onChange({ ...c, px: o.x > 0 ? clamp(d.px - (e.clientX - d.x) / o.x) : 0.5, py: o.y > 0 ? clamp(d.py - (e.clientY - d.y) / o.y) : 0.5 });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </div>
      <p className="mt-1.5 text-center text-xs text-muted">{c.fit ? "The whole photo is shown." : "Drag the photo to move it."}</p>
      <label className={cn("mt-3 flex items-center gap-3 text-sm", c.fit && "opacity-40")}>
        <span className="w-12 font-semibold">Zoom</span>
        <input type="range" min={1} max={3} step={0.05} value={c.zoom} disabled={c.fit} onChange={(e) => onChange({ ...c, zoom: Number(e.target.value) })} className="flex-1 accent-brand" aria-label="Zoom" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={!!c.fit} onClick={() => onChange({ ...c, fit: !c.fit })} className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1", c.fit ? "bg-brand text-white ring-brand" : "bg-white text-ink ring-line hover:bg-surface")}>
          <Maximize2 className="size-3.5" aria-hidden="true" /> Show whole photo
        </button>
        <button type="button" onClick={() => onChange(undefined)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:bg-surface">
          <RotateCcw className="size-3.5" aria-hidden="true" /> Reset
        </button>
      </div>
    </div>
  );
}
