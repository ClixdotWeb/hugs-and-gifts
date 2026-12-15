"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Thumb } from "@/components/admin/OrderTools";

export interface ViewerPhoto {
  url: string;
  name?: string;
  width?: number;
  height?: number;
}

/**
 * Customer photos as thumbnails that open in a viewer over the page. Close it with the ✕, by
 * clicking anywhere around the photo, or with Esc; ← → move between photos.
 */
export function PhotoViewer({ photos, size = 64, firstSize, max }: { photos: ViewerPhoto[]; size?: number; firstSize?: number; max?: number }) {
  const [open, setOpen] = useState<number>();
  const close = useCallback(() => setOpen(undefined), []);
  const move = useCallback((d: number) => setOpen((i) => (i === undefined ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (open === undefined) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    // keep the page behind from scrolling while the viewer is open
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, close, move]);

  const shown = max ? photos.slice(0, max) : photos;
  const p = open === undefined ? undefined : photos[open];
  return (
    <>
      {shown.map((ph, n) => (
        <button key={`${ph.url}-${n}`} type="button" onClick={() => setOpen(n)} title="View photo" aria-label={`View ${ph.name ?? `photo ${n + 1}`}`} className="rounded-xl transition hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <Thumb src={ph.url} size={n === 0 && firstSize ? firstSize : size} />
        </button>
      ))}
      {max && photos.length > max && <span className="self-end text-xs text-muted">+{photos.length - max}</span>}

      {p && open !== undefined && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-10" role="dialog" aria-modal="true" aria-label="Photo">
          {/* clicking anywhere around the photo closes it */}
          <button type="button" aria-label="Close" onClick={close} className="absolute inset-0 cursor-zoom-out bg-black/80 backdrop-blur-sm" />
          {/* only the photo and its caption catch clicks; everything around them closes the viewer */}
          <div className="pointer-events-none relative flex max-h-full flex-col items-center">
            <Image
              src={p.url}
              alt={p.name ?? "Customer photo"}
              width={p.width || 1600}
              height={p.height || 1200}
              sizes="90vw"
              unoptimized={p.url.startsWith("data:")}
              className="pointer-events-auto h-auto max-h-[75vh] w-auto max-w-[90vw] rounded-lg object-contain shadow-2xl"
            />
            <div className="pointer-events-auto relative mt-3 flex items-center gap-3 rounded-full bg-white/95 px-4 py-2 text-sm shadow-lg">
              <span className="font-semibold text-ink">{p.name ?? `Photo ${open + 1}`}</span>
              {p.width && p.height ? (
                <span className="text-muted">
                  {p.width}×{p.height}px
                </span>
              ) : null}
              {photos.length > 1 && (
                <span className="text-muted">
                  {open + 1} of {photos.length}
                </span>
              )}
              <a href={p.url} download target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                <Download className="size-4" aria-hidden="true" /> Full size
              </a>
            </div>
          </div>
          <button type="button" onClick={close} aria-label="Close photo" className="absolute right-4 top-4 rounded-full bg-white/95 p-2.5 text-ink shadow-lg hover:bg-white">
            <X className="size-5" aria-hidden="true" />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2.5 text-ink shadow-lg hover:bg-white">
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => move(1)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2.5 text-ink shadow-lg hover:bg-white">
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
