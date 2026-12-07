"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Sticker, type StickerName } from "./HeroStickers";

/**
 * Scroll-driven hero (tablet/desktop): real product photos float around the copy; as you scroll,
 * the hero stays pinned while the photos glide in, straighten and lock together into a tidy
 * gallery grid in the centre, over the copy (which fades back). Then the page scrolls on.
 *
 * - The copy's fade reads the CSS variable --hero-p (0 → 1), set here from scroll progress.
 * - Phones (< 640px) and reduced-motion visitors get the plain hero (no tall scroll track).
 */

/** where each photo starts, as fractions of the viewport from its centre, plus a tilt */
const START = [
  { fx: -0.4, fy: -0.2, r: -8 },
  { fx: -0.43, fy: 0.12, r: 6 },
  { fx: -0.31, fy: 0.34, r: -3 },
  { fx: -0.225, fy: -0.24, r: 4 }, // inner ones: desktop only (they'd touch the copy on tablets)
  { fx: 0.4, fy: -0.21, r: 7 },
  { fx: 0.435, fy: 0.11, r: -5 },
  { fx: 0.315, fy: 0.33, r: 3 },
  { fx: 0.23, fy: -0.25, r: -4 },
];
const INNER = new Set([3, 7]);

/** a sticker slapped on a corner of each photo (it travels with the photo when they gather) */
const PHOTO_STICKERS: { name: StickerName; size: number; tilt: number; pos: React.CSSProperties }[] = [
  { name: "love", size: 0.62, tilt: -14, pos: { right: "-30%", top: "-12%" } },
  { name: "daisy", size: 0.42, tilt: 0, pos: { right: "-16%", top: "-14%" } },
  { name: "heart", size: 0.5, tilt: -6, pos: { right: "-24%", bottom: "-10%" } },
  { name: "hat", size: 0.36, tilt: -16, pos: { left: "-16%", top: "-20%" } },
  { name: "sparkle", size: 0.26, tilt: 0, pos: { right: "-12%", top: "-12%" } },
  { name: "birthday", size: 0.72, tilt: -10, pos: { left: "-34%", bottom: "-12%" } },
  { name: "cake", size: 0.36, tilt: 8, pos: { left: "-14%", bottom: "-14%" } },
  { name: "smiley", size: 0.36, tilt: 12, pos: { right: "-16%", top: "-14%" } },
];

type Layout = { W: number; H: number; w: number; wide: boolean };

export function HeroGather({ photos, children }: { photos: string[]; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);

  useEffect(() => {
    const measure = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      setLayout(W < 640 ? null : { W, H, w: Math.round(Math.min(200, Math.max(118, W * 0.11))), wide: W >= 1024 });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.35 });
  const active = !!layout && !reduce;

  const shown = layout ? photos.map((src, i) => ({ src, i })).filter(({ i }) => layout.wide || !INNER.has(i)) : [];

  return (
    <div ref={track} className={active ? "relative h-[240svh]" : "relative"}>
      <motion.div
        className={active ? "hero-gather sticky top-0 h-svh overflow-hidden" : undefined}
        style={active ? ({ "--hero-p": progress } as unknown as React.CSSProperties) : undefined}
      >
        {children}

        {layout && (
          <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
            {shown.map(({ src, i }, n) => (
              <Photo key={src} src={src} index={i} order={n} count={shown.length} layout={layout} progress={progress} still={!active} part="photo" />
            ))}
            {/* stickers above every photo, each following its own photo */}
            {shown.map(({ src, i }, n) => (
              <Photo key={`s-${src}`} src={src} index={i} order={n} count={shown.length} layout={layout} progress={progress} still={!active} part="sticker" />
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

function Photo({
  src,
  index,
  order,
  count,
  layout,
  progress,
  still,
  part,
}: {
  src: string;
  index: number;
  order: number;
  count: number;
  layout: Layout;
  progress: MotionValue<number>;
  still: boolean;
  part: "photo" | "sticker";
}) {
  const { W, H, w } = layout;
  const h = Math.round(w * 1.25);
  const s = START[index];
  const sticker = PHOTO_STICKERS[index];

  // end: a tidy grid (4 × 2 on desktop, 3 × 2 on tablets), centred, slightly larger
  const cols = count >= 8 ? 4 : 3;
  const scaleEnd = layout.wide ? 1.12 : 1.45; // tablets have fewer photos, so each ends larger
  const gap = 14;
  const cw = w * scaleEnd;
  const ch = h * scaleEnd;
  const col = order % cols;
  const row = Math.floor(order / cols);
  const endX = (col - (cols - 1) / 2) * (cw + gap);
  const endY = (row - 0.5) * (ch + gap) + H * 0.03;

  // each photo moves on its own slightly offset window, so they arrive one after another
  const a = 0.04 + order * 0.035;
  const b = Math.min(1, 0.62 + order * 0.035);
  const x = useTransform(progress, [a, b], [s.fx * W, endX], { clamp: true });
  const y = useTransform(progress, [a, b], [s.fy * H, endY], { clamp: true });
  const rotate = useTransform(progress, [a, b], [s.r, 0], { clamp: true });
  const scale = useTransform(progress, [a, b], [1, scaleEnd], { clamp: true });

  return (
    <motion.div
      className="absolute left-1/2 top-1/2"
      style={still ? { x: s.fx * W, y: s.fy * H, rotate: s.r, width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2 } : { x, y, rotate, scale, width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2 }}
    >
      {/* entrance: each photo settles in once, one after another */}
      {part === "photo" && (
      <motion.div
        className="size-full rounded-[18px] bg-white p-1.5 shadow-[0_24px_50px_-22px_rgba(91,26,46,0.55),0_4px_12px_-6px_rgba(91,26,46,0.25)] ring-1 ring-black/5"
        initial={{ opacity: 0, scale: 0.85, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.35 + order * 0.08, ease: [0.22, 1, 0.36, 1] }}
      >
        <span className="relative block size-full overflow-hidden rounded-[13px] bg-brand-100">
          <Image src={src} alt="" fill sizes="220px" className="object-cover" loading="eager" />
        </span>
      </motion.div>
      )}
      {/* the sticker pops on just after its photo arrives */}
      {part === "sticker" && (
        <Sticker name={sticker.name} tilt={sticker.tilt} size={Math.round(w * sticker.size)} delay={900 + order * 110} style={sticker.pos} />
      )}
    </motion.div>
  );
}
