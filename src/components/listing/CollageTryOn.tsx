"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, RectangleHorizontal, RectangleVertical, Shuffle, Square, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { frameSlots, layoutsFor, type GapSize, type Layout } from "@/components/editor/layouts";
import { cn } from "@/lib/format";

/**
 * "Try it before you upload": a live collage hanging in a living room. Shoppers pick how many
 * photos, a layout, the shape, the gaps and the background, and see it change on the wall. "Use
 * this layout" opens the collage frame's editor with the same choices (layouts come from the same
 * engine the editor uses, so the ids match).
 *
 * Room: public/pictures/room-living.jpg (Pexels 12277014). Sample photos: public/pictures/samples
 * (Pexels, free licence). The frame sits centred on the empty wall above the sofa; all positions
 * are percentages of the room photo, which keeps its aspect ratio at every size.
 */

const ROOM_ASPECT = 1440 / 1125;
const WALL = { cx: 0.6, bottom: 0.415, maxH: 0.34, maxW: 0.3 }; // fractions of the room photo
const SAMPLES = Array.from({ length: 12 }, (_, i) => `/pictures/samples/family-${i + 1}.webp`);
const MIN = 2;
const MAX = 12;
const PRODUCT = "four-photo-collage-frame";

const SHAPES = [
  { id: "portrait", label: "Vertical", aspect: 0.8, Icon: RectangleVertical },
  { id: "landscape", label: "Horizontal", aspect: 1.25, Icon: RectangleHorizontal },
  { id: "square", label: "Square", aspect: 1, Icon: Square },
] as const;
type ShapeId = (typeof SHAPES)[number]["id"];

const BACKGROUNDS = [
  { value: "#ffffff", label: "White" },
  { value: "#1d3557", label: "Navy" },
  { value: "#141414", label: "Black" },
];

export function CollageTryOn() {
  const [count, setCount] = useState(3);
  const [shapeId, setShapeId] = useState<ShapeId>("portrait");
  const [gap, setGap] = useState<GapSize>("thin");
  const [bg, setBg] = useState("#ffffff");
  const [layoutId, setLayoutId] = useState<string>("hero-stack");
  const [order, setOrder] = useState(() => SAMPLES.map((_, i) => i));
  const [more, setMore] = useState(true);
  const rail = useRef<HTMLUListElement>(null);

  const shape = SHAPES.find((s) => s.id === shapeId)!;
  const layouts = layoutsFor(count, shape.aspect);
  const layout: Layout = layouts.find((l) => l.id === layoutId) ?? layouts[0];
  const slots = frameSlots(layout.cells, shape.aspect, { gap, border: "none", band: 0, bandAt: "bottom" });

  // frame size on the wall, as fractions of the room photo's width and height
  const hFrac = Math.min(WALL.maxH, (WALL.maxW * ROOM_ASPECT) / shape.aspect);
  const wFrac = (hFrac * shape.aspect) / ROOM_ASPECT;

  const shuffle = () => {
    const others = layouts.filter((l) => l.id !== layout.id);
    setLayoutId((pickRandom(others) ?? layout).id);
    setOrder((o) => shuffled(o));
  };
  const scrollRail = (dir: number) => rail.current?.scrollBy({ left: dir * 240, behavior: "smooth" });

  const bgName = BACKGROUNDS.find((b) => b.value === bg)?.label ?? "Custom";
  const query = new URLSearchParams({ design: "1", n: String(count), layout: layout.id, shape: shapeId, gap, bg });
  const href = `/product/${PRODUCT}?${query}`;

  const seg = (on: boolean) =>
    cn(
      "flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-sm font-semibold transition-colors",
      on ? "border-brand-500 bg-brand-50 text-brand-900 ring-1 ring-brand-500" : "border-line bg-white text-ink hover:border-brand-300",
    );

  return (
    <section aria-labelledby="tryon-heading" className="mb-12 sm:mb-16">
      <div className="mb-6 text-center sm:mb-8">
        <p className="eyebrow">Collage frames</p>
        <h2 id="tryon-heading" className="section-title mt-2">
          Try it before you upload
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted sm:text-[15px]">See your collage on a wall. Choose the photos, layout and finish, then add your own pictures.</p>
      </div>

      <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_70px_-40px_rgba(29,53,87,0.45)] ring-1 ring-line lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* the room, with the live collage on the wall */}
        <div className="relative min-w-0 self-start lg:self-stretch">
          <div className="relative w-full lg:h-full" style={{ aspectRatio: `${ROOM_ASPECT}` }}>
            <Image src="/pictures/room-living.jpg" alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover object-[60%_50%]" />
            {/* the frame */}
            <div
              className="absolute transition-[width,height,left,top] duration-500 ease-out"
              style={{
                width: `${wFrac * 100}%`,
                height: `${hFrac * 100}%`,
                left: `${(WALL.cx - wFrac / 2) * 100}%`,
                top: `${(WALL.bottom - hFrac) * 100}%`,
              }}
              role="img"
              aria-label={`Preview: ${count} photos in the ${layout.name} layout, ${shape.label.toLowerCase()}, ${gap} gaps, ${bgName.toLowerCase()} background`}
            >
              <div
                className="relative size-full overflow-hidden shadow-[0_22px_30px_-14px_rgba(0,0,0,0.45),0_3px_8px_-2px_rgba(0,0,0,0.2)] ring-1 ring-black/10 transition-colors duration-300"
                style={{ background: bg }}
              >
                {slots.map((s, i) => (
                  <div
                    key={i}
                    className="absolute overflow-hidden transition-[left,top,width,height] duration-500 ease-out"
                    style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }}
                  >
                    <Image src={SAMPLES[order[i % order.length]]} alt="" fill sizes="(min-width: 1024px) 220px, 30vw" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={shuffle}
              className="absolute right-4 top-4 flex h-10 items-center gap-2 rounded-full bg-white/90 px-4 text-sm font-semibold text-brand-900 shadow-soft backdrop-blur hover:bg-white"
            >
              <Shuffle className="size-4" aria-hidden="true" /> Shuffle
            </button>
            <p className="absolute bottom-3 left-4 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-muted backdrop-blur">Sample photos · yours replace them</p>
          </div>
        </div>

        {/* controls */}
        <div className="flex min-w-0 flex-col gap-7 p-6 sm:p-8 lg:p-10">
          {/* how many photos */}
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3 id="tryon-count" className="text-base font-bold sm:text-lg">
                How many photos?
              </h3>
              <div className="flex items-center gap-1 rounded-full bg-surface p-1">
                <button type="button" onClick={() => setCount((c) => Math.max(MIN, c - 1))} disabled={count <= MIN} className="flex size-9 items-center justify-center rounded-full bg-white text-lg shadow-sm disabled:opacity-40" aria-label="One photo fewer">
                  −
                </button>
                <span className="w-9 text-center text-xl font-bold tabular-nums" aria-live="polite">
                  {count}
                </span>
                <button type="button" onClick={() => setCount((c) => Math.min(MAX, c + 1))} disabled={count >= MAX} className="flex size-9 items-center justify-center rounded-full bg-white text-lg shadow-sm disabled:opacity-40" aria-label="One photo more">
                  +
                </button>
              </div>
            </div>
            <input
              type="range"
              min={MIN}
              max={MAX}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              aria-labelledby="tryon-count"
              className="mt-4 w-full accent-brand-500"
            />
          </div>

          {/* layouts */}
          <div>
            <p className="mb-3 text-base font-bold sm:text-lg">
              {layouts.length} layouts for {count} photos
            </p>
            <div className="relative">
              <ul ref={rail} className="no-scrollbar flex snap-x gap-3 overflow-x-auto scroll-smooth px-0.5 py-1" aria-label="Layouts">
                {layouts.map((l) => {
                  const on = l.id === layout.id;
                  return (
                    <li key={l.id} className="shrink-0 snap-start">
                      <button type="button" onClick={() => setLayoutId(l.id)} aria-pressed={on} className="group flex w-[104px] flex-col items-center gap-2">
                        <span className={cn("flex h-[88px] w-full items-center justify-center rounded-2xl border bg-white transition-colors", on ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "border-line group-hover:border-brand-300")}>
                          <Thumb layout={l} aspect={shape.aspect} on={on} />
                        </span>
                        <span className={cn("text-[13px] font-semibold", on ? "text-brand" : "text-ink")}>{l.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {layouts.length > 3 && (
                <>
                  <button type="button" onClick={() => scrollRail(-1)} className="absolute -left-3 top-[44px] hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-soft ring-1 ring-line hover:bg-surface sm:flex" aria-label="Previous layouts">
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => scrollRail(1)} className="absolute -right-3 top-[44px] hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-soft ring-1 ring-line hover:bg-surface sm:flex" aria-label="More layouts">
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* more: shape, gap, background */}
          <div className="rounded-2xl border border-line">
            <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
              <span>
                <span className="block text-base font-bold">More</span>
                <span className="block text-sm text-muted">
                  {shape.label} · {gap === "none" ? "No" : gap[0].toUpperCase() + gap.slice(1)} gap · {bgName} background
                </span>
              </span>
              <ChevronDown className={cn("size-5 shrink-0 transition-transform", more && "rotate-180")} aria-hidden="true" />
            </button>
            {more && (
              <div className="space-y-4 border-t border-line px-4 pb-4 pt-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Shape</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {SHAPES.map(({ id, label, Icon }) => (
                        <button key={id} type="button" aria-pressed={shapeId === id} onClick={() => setShapeId(id)} className={seg(shapeId === id)}>
                          <Icon className="size-5" aria-hidden="true" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Gap</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {(["none", "thin", "wide"] as const).map((g) => (
                        <button key={g} type="button" aria-pressed={gap === g} onClick={() => setGap(g)} className={seg(gap === g)}>
                          <span className="flex h-5 items-center" aria-hidden="true" style={{ gap: g === "none" ? 0 : g === "thin" ? 2 : 5 }}>
                            <span className="h-4 w-2 rounded-[2px] bg-current" />
                            <span className="h-4 w-2 rounded-[2px] bg-current" />
                          </span>
                          {g[0].toUpperCase() + g.slice(1)}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </div>
                <fieldset className="flex flex-wrap items-center gap-3">
                  <legend className="float-left mr-1 text-sm font-semibold">Background</legend>
                  {BACKGROUNDS.map((b) => (
                    <button
                      key={b.value}
                      type="button"
                      aria-pressed={bg === b.value}
                      aria-label={b.label}
                      onClick={() => setBg(b.value)}
                      className={cn("h-10 flex-1 rounded-xl border", bg === b.value ? "border-brand-500 ring-2 ring-brand-500 ring-offset-1" : "border-line")}
                      style={{ background: b.value }}
                    />
                  ))}
                  <label className={cn("relative h-10 flex-1 cursor-pointer overflow-hidden rounded-xl border bg-[linear-gradient(90deg,#f87171,#facc15,#4ade80,#60a5fa,#c084fc)]", !BACKGROUNDS.some((b) => b.value === bg) ? "border-brand-500 ring-2 ring-brand-500 ring-offset-1" : "border-line")}>
                    <span className="sr-only">Custom background colour</span>
                    <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                  </label>
                </fieldset>
              </div>
            )}
          </div>

          {/* actions */}
          <div className="mt-auto space-y-3">
            <Link href={href} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-500 text-base font-semibold text-white shadow-[0_14px_30px_-14px_rgba(61,123,191,0.8)] transition-colors hover:bg-brand">
              Use this layout <ArrowRight className="size-5" aria-hidden="true" />
            </Link>
            <Link href={`${href}&photos=1`} className="flex items-center justify-center gap-2 py-1 text-[15px] font-semibold text-brand hover:text-brand-900">
              <Upload className="size-4" aria-hidden="true" /> My photos
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function pickRandom<T>(list: T[]): T | undefined {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffled<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function Thumb({ layout, aspect, on }: { layout: Layout; aspect: number; on: boolean }) {
  const box = 60;
  const w = aspect >= 1 ? box : box * aspect;
  const h = aspect >= 1 ? box / aspect : box;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {layout.cells.map((c, i) => (
        <rect key={i} x={c.x * w + 1.3} y={c.y * h + 1.3} width={Math.max(1, c.w * w - 2.6)} height={Math.max(1, c.h * h - 2.6)} rx={1.5} className={on ? "fill-brand-300" : "fill-[#d5dbe3]"} />
      ))}
    </svg>
  );
}
