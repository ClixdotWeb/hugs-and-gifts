"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Box, ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { viewerLook } from "@/components/editor/model-look";
import { defaultFinish, hasFinishes } from "@/data/finishes";
import { defaultOptions, profileFor } from "@/data/product-profiles";
import type { Product } from "@/data/types";
import { cn } from "@/lib/format";
import { useProductView } from "@/lib/product-view";
import { samplePhotos } from "@/data/sample-photos";
import { products as builtInProducts } from "@/data/products";
import { useArrangedPhotos } from "./arranged-photos";

const BUILT_IN = new Set(builtInProducts.map((p) => p.slug));

const Viewer3D = dynamic(() => import("@/components/editor/Viewer3D"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-surface">
      <p className="text-[13px] text-muted">Building the 3D view...</p>
    </div>
  ),
});

/** sample photos for the 3D view before personalising (two side by side for a two-photo mug) */
export function useSampleArt(
  enabled: boolean,
  two: boolean,
  aspect: number,
  slots?: { x: number; y: number; w: number; h: number }[],
  template?: { background?: string; decor?: "slip"; texts?: { text: string; color: string; size: number; x: number; y: number; fontId: string; align?: "left" }[] },
) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    // several photo spaces, or one that sits beside printed text (a name slip)
    const multi = slots && (slots.length > 1 || (slots.length === 1 && (slots[0].w < 0.99 || slots[0].h < 0.99))) ? slots : undefined;
    const srcs = multi
      ? samplePhotos(multi.length)
      : two
        ? samplePhotos(2)
        : samplePhotos(1);
    Promise.all(
      srcs.map(
        (src) =>
          new Promise<HTMLImageElement>((res, rej) => {
            const im = new window.Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = src;
          }),
      ),
    )
      .then((imgs) => {
        if (!live) return;
        const W = 1600;
        const H = Math.round(W / aspect);
        const c = document.createElement("canvas");
        c.width = W;
        c.height = H;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, W, H);
        if (multi) {
          if (template?.background) {
            ctx.fillStyle = template.background;
            ctx.fillRect(0, 0, W, H);
          }
          // each photo cover-cropped into its own place in the layout
          imgs.forEach((im, i) => {
            const s = multi[i];
            const x = s.x * W;
            const y = s.y * H;
            const sw = s.w * W;
            const sh = s.h * H;
            const sc = Math.max(sw / im.naturalWidth, sh / im.naturalHeight);
            ctx.save();
            ctx.beginPath();
            if (template?.decor === "slip") ctx.roundRect(x, y, sw, sh, Math.min(sw, sh) * 0.1);
            else ctx.rect(x, y, sw, sh);
            ctx.clip();
            ctx.drawImage(im, x + (sw - im.naturalWidth * sc) / 2, y + (sh - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
            ctx.restore();
          });
          if (template?.decor === "slip") {
            const m = H * 0.04;
            ctx.strokeStyle = "rgba(29,53,87,0.55)";
            ctx.lineWidth = Math.max(1, H * 0.008);
            ctx.setLineDash([H * 0.03, H * 0.02]);
            ctx.beginPath();
            ctx.roundRect(m, m, W - 2 * m, H - 2 * m, H * 0.06);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          // the product's ready-made text (e.g. the name slip's name, class, roll no…)
          for (const t of template?.texts ?? []) {
            ctx.fillStyle = t.color;
            ctx.textAlign = t.align ?? "center";
            ctx.textBaseline = "middle";
            const face = `${t.fontId === "modern" ? "Arial, sans-serif" : "Georgia, serif"}`;
            const weight = t.fontId === "modern" || t.size > 0.1 ? "700" : "500";
            let px = Math.round(t.size * H);
            ctx.font = `${weight} ${px}px ${face}`;
            const room = W * 0.93 - t.x * W;
            if (t.align === "left" && ctx.measureText(t.text).width > room) {
              px = Math.floor((px * room) / ctx.measureText(t.text).width);
              ctx.font = `${weight} ${px}px ${face}`;
            }
            ctx.fillText(t.text, t.x * W, t.y * H);
          }
          setUrl(c.toDataURL("image/jpeg", 0.9));
          return;
        }
        const cell = W / imgs.length;
        imgs.forEach((im, i) => {
          const sc = Math.max(cell / im.naturalWidth, H / im.naturalHeight);
          ctx.save();
          ctx.beginPath();
          ctx.rect(i * cell + (i ? 4 : 0), 0, cell - (imgs.length > 1 ? 4 : 0), H);
          ctx.clip();
          ctx.drawImage(im, i * cell + (cell - im.naturalWidth * sc) / 2, (H - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc);
          ctx.restore();
        });
        setUrl(c.toDataURL("image/jpeg", 0.9));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [enabled, two, aspect, slots, template]);
  return url;
}

/**
 * Image gallery: thumbnails, swipe, a gentle enlarge on hover, full-screen zoom view on tap.
 * With `product`, products that have a 3D model get a 3D view too: sample photos in the chosen
 * colour before personalising, then the customer's own design once they have made it.
 */
export function ProductGallery({ images, name, product }: { images: string[]; name: string; product?: Product }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const touch = useRef<number | null>(null);
  const go = (i: number) => setIndex((i + images.length) % images.length);

  const profile = useMemo(() => (product ? profileFor(product) : undefined), [product]);
  const finishes = product ? hasFinishes(product) : false;
  const has3d = !!profile && profile.views.includes("3d");
  const view = useProductView(product?.slug ?? "");
  const size = product?.sizes.find((x) => x.id === view.sizeId) ?? product?.sizes[0];
  // a product added in the dashboard is shown as its design in 3D: its photos arranged in its layout
  // (the same view the dashboard previews), with no separate photo strip
  const ownDesign = !!product && has3d && !BUILT_IN.has(product.slug) && images.length > 0;
  const [mode, setMode] = useState<"photos" | "3d">(ownDesign ? "3d" : "photos");
  const sampleTemplate = useMemo(() => (profile?.startTexts ? { background: profile.startBackground, decor: profile.startDecor, texts: profile.startTexts } : undefined), [profile]);
  // once personalised, jump to the 3D view of the new design
  const [seenArt, setSeenArt] = useState(view.art);
  if (view.art !== seenArt) {
    setSeenArt(view.art);
    if (view.art) setMode("3d");
  }
  const sample = useSampleArt(has3d && mode === "3d" && !view.art && !profile?.panels, (profile?.startPhotos ?? 1) >= 2, size ? size.widthIn / size.heightIn : 1, product?.personalisation.photoSlots, sampleTemplate);
  // the three-panel mug shows a sample of its own: a photo, a calendar and a collage
  const [panelSample, setPanelSample] = useState<string>();
  const wantPanel = !!profile?.panels && has3d && mode === "3d" && !view.art && !panelSample;
  useEffect(() => {
    if (!wantPanel || !size) return;
    let live = true;
    import("@/components/editor/panel-mug")
      .then((m) => m.panelSampleArt(size.widthIn / size.heightIn, samplePhotos(5)))
      .then((url) => live && setPanelSample(url));
    return () => {
      live = false;
    };
  }, [wantPanel, size]);
  const slotsOf = product?.personalisation.photoSlots ?? [];
  const arranged = useArrangedPhotos(ownDesign && slotsOf.length > 1 ? images : [], slotsOf, size ? size.widthIn / size.heightIn : 1);
  const ownArt = ownDesign ? (slotsOf.length > 1 ? arranged : images[0]) : undefined;
  const art3d = view.art ?? ownArt ?? (profile?.panels ? panelSample : sample);
  const show3d = has3d && mode === "3d";

  return (
    <div className="lg:sticky lg:top-36">
      {show3d && size && profile ? (
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface" role="img" aria-label={`${view.art ? "Your design" : "Sample photos"} on the ${name}, in 3D. Drag to turn it.`}>
          {art3d && (
            <Viewer3D
              art={art3d}
              {...viewerLook(profile, { ...defaultOptions(profile), ...view.opts }, finishes ? defaultFinish(product!.personalisation.mockup) : undefined)}
              shape={view.shape}
              slots={product!.personalisation.photoSlots}
              phone={profile.id === "phone" ? size.id : undefined}
              sides={view.photos ?? profile.startPhotos ?? 1}
              sideButtons={!!profile.panels}
              w={size.widthIn}
              h={size.heightIn}
            />
          )}
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-900 shadow-soft ring-1 ring-line">
            {view.art ? "Your design" : ownDesign ? "Drag to turn · personalise to use your photos" : "Sample photos · personalise to see yours"}
          </span>
        </div>
      ) : (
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
      )}

      {!ownDesign && (
      <ul className="mt-3 flex gap-2" aria-label="Product images">
        {has3d && (
          <li>
            <button
              type="button"
              onClick={() => setMode("3d")}
              aria-label={view.art ? "Show your design in 3D" : "Show in 3D"}
              aria-current={show3d}
              className={cn(
                "relative flex size-16 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl border-2 bg-brand-50 text-brand sm:size-20",
                show3d ? "border-brand" : "border-transparent ring-1 ring-brand-200",
              )}
            >
              <Box className="size-5" aria-hidden="true" />
              <span className="text-[11px] font-bold">3D</span>
            </button>
          </li>
        )}
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => {
                setIndex(i);
                setMode("photos");
              }}
              aria-label={`Show image ${i + 1}`}
              aria-current={!show3d && i === index}
              className={cn("relative block size-16 overflow-hidden rounded-xl border-2 sm:size-20", !show3d && i === index ? "border-brand" : "border-transparent")}
            >
              {/* thumbnails sit right under the main photo, so load them straight away */}
              <Image src={src} alt="" fill sizes="80px" loading="eager" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      )}

      {/* drawn at the top of the page (not inside the pinned gallery column), so it covers the header too */}
      {lightbox && createPortal(<Lightbox images={images} index={index} name={name} onIndex={setIndex} onClose={() => setLightbox(false)} />, document.body)}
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
