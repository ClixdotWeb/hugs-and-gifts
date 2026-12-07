"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";

/** Image gallery: thumbnails, swipe, a gentle enlarge on hover, full-screen zoom view on tap. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const touch = useRef<number | null>(null);
  const go = (i: number) => setIndex((i + images.length) % images.length);

  return (
    <div className="lg:sticky lg:top-36">
      <div
        className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-2xl bg-surface"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
        onClick={() => setLightbox(true)}
      >
        <Image
          src={images[index]}
          alt={`${name} — image ${index + 1} of ${images.length}`}
          fill
          sizes="(max-width: 1024px) 100vw, 600px"
          loading={index === 0 ? "eager" : undefined}
          fetchPriority={index === 0 ? "high" : undefined}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightbox(true);
          }}
          className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold shadow"
          aria-label="Open full-screen zoom"
        >
          <ZoomIn className="size-4" aria-hidden="true" /> Zoom
        </button>
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 sm:hidden" aria-hidden="true">
          {images.map((_, i) => (
            <span key={i} className={cn("h-1.5 rounded-full bg-ink/40 transition-all", i === index ? "w-5 bg-ink/80" : "w-1.5")} />
          ))}
        </div>
      </div>

      <ul className="mt-3 flex gap-2" aria-label="Product images">
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={cn("relative block size-16 overflow-hidden rounded-xl border-2 sm:size-20", i === index ? "border-brand" : "border-transparent")}
            >
              {/* thumbnails sit right under the main photo, so load them straight away */}
              <Image src={src} alt="" fill sizes="80px" loading="eager" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>

      {lightbox && <Lightbox images={images} index={index} name={name} onIndex={setIndex} onClose={() => setLightbox(false)} />}
    </div>
  );
}

function Lightbox({
  images,
  index,
  name,
  onIndex,
  onClose,
}: {
  images: string[];
  index: number;
  name: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    setScale(1);
    onIndex((i + images.length) % images.length);
  };
  useEffect(() => {
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  });
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${name} images`} className="fixed inset-0 z-[90] flex flex-col bg-black/95 text-white">
      <div className="flex items-center justify-between p-3">
        <p className="text-sm">
          {index + 1} / {images.length}
        </p>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-white/10">
          <X className="size-6" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex-1 overflow-auto" onDoubleClick={() => setScale((s) => (s > 1 ? 1 : 2.5))}>
        <div className="relative mx-auto h-full w-full" style={{ transform: `scale(${scale})`, transformOrigin: "center", transition: "transform .2s" }}>
          <Image src={images[index]} alt={`${name} — image ${index + 1}`} fill sizes="100vw" className="object-contain" />
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 p-4">
        <button type="button" onClick={() => go(index - 1)} aria-label="Previous image" className="rounded-full bg-white/10 p-3 hover:bg-white/20">
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => setScale((s) => (s > 1 ? 1 : 2.5))} className="rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20">
          {scale > 1 ? "Zoom out" : "Zoom in"}
        </button>
        <button type="button" onClick={() => go(index + 1)} aria-label="Next image" className="rounded-full bg-white/10 p-3 hover:bg-white/20">
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
