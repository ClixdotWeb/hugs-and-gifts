"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { brand } from "@/config/brand";
import { cn } from "@/lib/format";

/**
 * Scroll-driven envelope opening for the Gift Finder — built to move like paper in a hand.
 *
 * The envelope stays fixed in the centre of a white stage. Scroll progress is smoothed by a spring
 * (so motion has weight and settles), then shaped by damped-spring curves:
 *   0.00–0.08  envelope settles into place
 *   0.08–0.30  flap peels open on its hinge (3D), overshoots a touch and settles; light and the
 *              shadow it casts into the envelope change with its angle
 *   0.32–0.52  the folded card is drawn up out of the pocket with a slight stick-slip wiggle
 *   0.52–0.68  it comes forward, down in front of the envelope
 *   0.64–0.80  it unfolds with a small paper bounce
 *   0.74–0.91  heading, body and the quiz button reveal
 *
 * Art: scripts/build-envelope.mjs cuts envlp1/envlp2 (927×1152 canvas) into
 *   closed-body · flap-front · flap-back · open-back · pocket.
 * Every position below is in % of that canvas; `--u` is one canvas pixel on screen.
 */

// canvas geometry (px of the 927×1152 art) — see build-envelope.mjs
const C = { w: 927, h: 1152 };
const BODY = { left: 98, top: 398, width: 741, bottom: 939 };
const FLAP = { left: 98, top: 396, width: 741, height: 329 };
const HINGE_OVERLAP = 6; // the flap's inside tucks a few px behind the body so no seam shows at the hinge
const CARD = { left: 168, top: 170, width: 600, height: 740 }; // unfolded box; folded = its lower half
const RISE = 485; // px the folded card travels to clear the pocket
const REST = 43; // final: box top at 127 → card centred in front of the open envelope
const HOLD_AT = 0.78;
const COMP = { top: 55, bottom: 939, cx: 468 }; // everything that is ever on screen

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const seg = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Normalised step response of a damped spring: 0 → 1 with natural acceleration and overshoot. */
function spring(t: number, zeta: number, omega: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}
const rad = (deg: number) => (deg * Math.PI) / 180;

const HEADING = ["Stuck on what to give?", "We'll help you pick."];
const BODY_COPY = "Choose the occasion, who it's for and your budget, and get a shortlist of gifts they'll actually keep.";

const media = (q: string) => ({
  subscribe: (cb: () => void) => {
    const m = window.matchMedia(q);
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  },
  get: () => window.matchMedia(q).matches,
});
const desktopQ = media("(min-width: 1024px)");
const reduceQ = media("(prefers-reduced-motion: reduce)");

export function EnvelopeReveal() {
  // hydration-safe: server and first client render assume motion + desktop
  const reduce = useSyncExternalStore(reduceQ.subscribe, reduceQ.get, () => false);
  const isDesktop = useSyncExternalStore(desktopQ.subscribe, desktopQ.get, () => true);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  // inertia: the scene follows the scroll like something with mass, then settles
  const smoothed = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.7, restDelta: 0.0005 });
  // the whole sequence plays in the first HOLD_AT of the scroll; the rest holds the open card still
  const timeline = useTransform(smoothed, (v) => Math.min(1, v / HOLD_AT));
  const finished = useMotionValue(1);
  const p = reduce ? finished : timeline;
  const k = isDesktop ? 1 : 1.12; // final card scale (bigger on phones so the text stays readable)

  // ---- envelope arrival (the only time it moves) ----
  const envY = useTransform(p, (v) => `${(1 - spring(seg(v, 0, 0.08), 0.75, 9)) * 3}%`);
  const envOpacity = useTransform(p, (v) => smooth(seg(v, 0, 0.05)));
  const envScale = useTransform(p, (v) => 0.96 + 0.04 * spring(seg(v, 0, 0.08), 0.75, 9));

  // ---- flap ----
  // hand-opened flap: slow peel as the seal lets go, steady swing, flops ~9° past flat, settles
  const theta = useTransform(p, (v) => {
    const t = seg(v, 0.08, 0.32);
    const swing = 180 * easeInOut(seg(t, 0, 0.84));
    const flop = 9 * Math.sin(Math.PI * seg(t, 0.68, 0.88)) - 3.5 * Math.sin(Math.PI * seg(t, 0.88, 1));
    return swing + flop;
  });
  const flapFront = useTransform(theta, (t) => `rotateX(${t}deg)`);
  const flapBack = useTransform(theta, (t) => `rotateX(${t - 180}deg)`);
  const frontLight = useTransform(theta, (t) => `brightness(${1 + 0.06 * Math.sin(rad(Math.min(t, 90)))})`);
  const backLight = useTransform(theta, (t) => `brightness(${0.82 + 0.18 * Math.max(0, -Math.cos(rad(t)))})`);
  const closedBody = useTransform(theta, (t) => 1 - smooth(seg(t, 15, 80)));
  const hingeShade = useTransform(theta, (t) => 0.3 * Math.sin(rad(Math.max(0, Math.min(180, t)))));
  const envTilt = useTransform(p, (v) => 2.5 * Math.sin(Math.PI * seg(v, 0.08, 0.32)));

  // ---- card: draw out (stick-slip) → come forward → unfold ----
  const cardY = useTransform(p, (v) => {
    const te = seg(v, 0.32, 0.52);
    const slip = Math.min(1, Math.max(0, te + 0.035 * Math.sin(6 * Math.PI * te)));
    const out = -RISE * smooth(slip);
    const forward = spring(seg(v, 0.52, 0.68), 0.62, 11);
    return pct(out + (RISE - REST) * forward, CARD.height);
  });
  const cardRotate = useTransform(p, (v) => {
    const te = seg(v, 0.32, 0.52);
    const tf = seg(v, 0.52, 0.68);
    return 1.4 * Math.sin(4 * Math.PI * te) * Math.sin(Math.PI * te) - 1.6 * Math.sin(Math.PI * tf) * (1 - tf);
  });
  const cardScale = useTransform(p, (v) => 1 + (k - 1) * spring(seg(v, 0.52, 0.68), 0.62, 11));
  const cardZ = useTransform(p, (v) => (v > 0.515 ? 7 : 4));
  const cardShadow = useTransform(p, (v) => 0.2 + 0.8 * smooth(seg(v, 0.5, 0.66)));
  const phi = useTransform(p, (v) => -180 + 180 * spring(seg(v, 0.64, 0.8), 0.62, 11));
  const topFront = useTransform(phi, (f) => `rotateX(${f}deg)`);
  const topBack = useTransform(phi, (f) => `rotateX(${f + 180}deg)`);
  const topLight = useTransform(phi, (f) => `brightness(${0.88 + 0.12 * Math.max(0, Math.cos(rad(f)))})`);
  const outsideLight = useTransform(phi, (f) => `brightness(${0.88 + 0.12 * Math.max(0, -Math.cos(rad(f)))})`);
  const foldShade = useTransform(phi, (f) => 0.28 * Math.sin(rad(-f)));

  // ---- text ----
  const buttonO = useTransform(p, (v) => smooth(seg(v, 0.85, 0.9)));
  const buttonY = useTransform(p, (v) => 12 * (1 - smooth(seg(v, 0.85, 0.9))));
  const hint = useTransform(p, (v) => 1 - seg(v, 0, 0.04));
  const [shine, setShine] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    if (v > 0.91 && !shine) setShine(true);
    else if (v < 0.85 && shine) setShine(false);
  });

  /** Keyboard users can tab to the link before it shows — jump to the end of the sequence. */
  const revealForFocus = () => {
    const el = sectionRef.current;
    if (!el || reduce || p.get() > 0.91) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * HOLD_AT, behavior: "instant" });
  };

  const words = BODY_COPY.split(" ");
  const art = "pointer-events-none select-none";

  return (
    <section
      ref={sectionRef}
      aria-labelledby="gift-finder-heading"
      className={cn(
        "relative bg-white [--gap:104px] [--off:0px] [--pt:40px] [--ucap:0.5px] [--uw:84vw] sm:[--gap:136px] sm:[--pt:56px] sm:[--ucap:0.84px] sm:[--uw:92vw] lg:[--off:36px]",
        !reduce && "h-[340vh] lg:h-[480vh]",
      )}
      style={
        {
          // one canvas pixel: fit the whole composition between the header and the bottom edge
          "--u": "min(calc((100svh - 150px) / 884), calc(var(--uw) / 741), var(--ucap))",
          // The envelope is centred in a full-height stage, so the empty space under it depends on the
          // screen. Cancel that space and leave the same gap to the next section's text everywhere:
          // --gap = envelope bottom → next heading, --pt = next section's top padding.
          marginBottom: `calc(var(--gap) - var(--pt) - (50svh - var(--off) - ${COMP.bottom - (COMP.top + COMP.bottom) / 2} * var(--u)))`,
        } as React.CSSProperties
      }
    >
      <motion.div
        className={cn("relative h-svh min-h-[560px] overflow-x-clip", !reduce && "sticky top-0")}
        initial={reduce ? { opacity: 0 } : false}
        whileInView={reduce ? { opacity: 1 } : undefined}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* the scene: a 927×1152 canvas, positioned so the composition is centred under the header */}
        <motion.div
          className="absolute"
          style={{
            width: `calc(${C.w} * var(--u))`,
            height: `calc(${C.h} * var(--u))`,
            left: `calc(50% - ${COMP.cx} * var(--u))`,
            top: `calc(50% + var(--off) - ${(COMP.top + COMP.bottom) / 2} * var(--u))`,
            y: envY,
            scale: envScale,
            opacity: envOpacity,
          }}
        >
          <motion.div className="absolute inset-0 origin-[50%_70%]" style={{ rotateX: envTilt, transformPerspective: 1600 }}>
            {/* soft shadow under the envelope body */}
            <div
              className="pointer-events-none absolute z-0 rounded-[2px] shadow-[0_calc(34*var(--u))_calc(60*var(--u))_calc(-18*var(--u))_rgba(29,53,87,0.28),0_calc(6*var(--u))_calc(14*var(--u))_rgba(29,53,87,0.10)]"
              style={{ left: pct(BODY.left, C.w), top: pct(BODY.top, C.h), width: pct(BODY.width, C.w), height: pct(BODY.bottom - BODY.top, C.h) }}
              aria-hidden="true"
            />

            {/* 1 · inside of the flap, folded up behind the envelope once it passes 90° */}
            <div className="pointer-events-none absolute inset-0 z-[1] [perspective:1400px]" style={{ perspectiveOrigin: `50% ${pct(FLAP.top + HINGE_OVERLAP, C.h)}` }} aria-hidden="true">
              <motion.div
                className="absolute origin-bottom [backface-visibility:hidden]"
                style={{
                  left: pct(FLAP.left, C.w),
                  top: pct(FLAP.top + HINGE_OVERLAP - FLAP.height, C.h),
                  width: pct(FLAP.width, C.w),
                  height: pct(FLAP.height, C.h),
                  transform: flapBack,
                  filter: backLight,
                }}
              >
                <Image src="/envelope/blue/flap-back.webp" alt="" fill unoptimized loading="eager" className={art} />
              </motion.div>
            </div>

            {/* 2 · inside of the envelope */}
            <div className="pointer-events-none absolute inset-0 z-[2]" aria-hidden="true">
              <Image src="/envelope/blue/open-back.webp" alt="" fill unoptimized loading="eager" className={art} />
            </div>

            {/* 3 · the card — inside the pocket (z 4), then in front of everything (z 7) */}
            <motion.div
              className="absolute origin-[50%_75%] [container-type:inline-size]"
              style={{
                left: pct(CARD.left, C.w),
                top: pct(CARD.top, C.h),
                width: pct(CARD.width, C.w),
                height: pct(CARD.height, C.h),
                y: cardY,
                rotate: cardRotate,
                scale: cardScale,
                zIndex: cardZ,
              }}
            >
              <Card
                p={p}
                words={words}
                buttonO={buttonO}
                buttonY={buttonY}
                shine={shine}
                onFocus={revealForFocus}
                topFront={topFront}
                topBack={topBack}
                topLight={topLight}
                outsideLight={outsideLight}
                foldShade={foldShade}
                shadow={cardShadow}
              />
            </motion.div>

            {/* 5 · front pocket */}
            <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true">
              <Image src="/envelope/blue/pocket.webp" alt="" fill unoptimized loading="eager" className={art} />
            </div>

            {/* 6 · closed envelope front (minus the flap), fades as the flap lifts */}
            <motion.div className="pointer-events-none absolute inset-0 z-[6]" style={{ opacity: closedBody }} aria-hidden="true">
              <Image src="/envelope/blue/closed-body.webp" alt="" fill unoptimized loading="eager" className={art} />
            </motion.div>

            {/* shadow the lifting flap throws into the envelope */}
            <motion.div
              className="pointer-events-none absolute z-[6] bg-gradient-to-b from-[rgba(29,53,87,0.55)] to-transparent"
              style={{ left: pct(BODY.left, C.w), top: pct(BODY.top, C.h), width: pct(BODY.width, C.w), height: pct(150, C.h), opacity: hingeShade }}
              aria-hidden="true"
            />

            {/* 8 · the flap, swinging on its hinge */}
            <div className="pointer-events-none absolute inset-0 z-[8] [perspective:1400px]" style={{ perspectiveOrigin: `50% ${pct(FLAP.top, C.h)}` }} aria-hidden="true">
              <motion.div
                className="absolute origin-top [backface-visibility:hidden]"
                style={{
                  left: pct(FLAP.left, C.w),
                  top: pct(FLAP.top, C.h),
                  width: pct(FLAP.width, C.w),
                  height: pct(FLAP.height, C.h),
                  transform: flapFront,
                  filter: frontLight,
                }}
              >
                <Image src="/envelope/blue/flap-front.webp" alt="" fill unoptimized loading="eager" className={art} />
              </motion.div>
            </div>
          </motion.div>
        </motion.div>

        {/* scroll hint */}
        {!reduce && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-brand-900/60"
            style={{ opacity: hint }}
            aria-hidden="true"
          >
            Scroll to open
            <ChevronDown className="env-bob size-4" />
          </motion.div>
        )}
      </motion.div>
    </section>
  );
}

/**
 * The letter: two halves hinged at the fold. The top half starts folded down over the bottom half
 * (showing its plain outside), and swings up to reveal the message.
 * Sizes are in cqw of the card, so the layout is identical at every scale.
 */
function Card({
  p,
  words,
  buttonO,
  buttonY,
  shine,
  onFocus,
  topFront,
  topBack,
  topLight,
  outsideLight,
  foldShade,
  shadow,
}: {
  p: MotionValue<number>;
  words: string[];
  buttonO: MotionValue<number>;
  buttonY: MotionValue<number>;
  shine: boolean;
  onFocus: () => void;
  topFront: MotionValue<string>;
  topBack: MotionValue<string>;
  topLight: MotionValue<string>;
  outsideLight: MotionValue<string>;
  foldShade: MotionValue<number>;
  shadow: MotionValue<number>;
}) {
  const paper = "env-paper absolute inset-x-0 h-1/2 ring-1 ring-[#efe2d2]";
  const rule = "pointer-events-none absolute border-brand-500/15";
  return (
    <div className="absolute inset-0 [perspective:1800px]" style={{ perspectiveOrigin: "50% 50%" }}>
      {/* drop shadow of the (folded or open) card */}
      <motion.div
        className="pointer-events-none absolute inset-x-[3%] bottom-[-2%] top-[52%] rounded-[50%] bg-[rgba(29,53,87,0.35)] blur-[calc(22*var(--u))]"
        style={{ opacity: shadow }}
        aria-hidden="true"
      />

      {/* bottom half — body, button, sign-off */}
      <div className={cn(paper, "bottom-0 rounded-b-[4px]")}>
        <span className={cn(rule, "inset-x-[3.5cqw] bottom-[3.5cqw] top-0 border-x border-b")} aria-hidden="true" />
        <div className="relative flex h-full flex-col items-center justify-center px-[9cqw] pb-[19cqw] text-center sm:pb-[15cqw]">
          <p className="max-w-[84cqw] text-[4.9cqw] leading-[1.55] sm:text-[4.4cqw] sm:leading-[1.6] text-[#4f6079] lg:max-w-[76cqw] lg:text-[3.9cqw]">
            {words.map((w, i) => (
              <span key={i}>
                <Word p={p} start={0.79 + (i / words.length) * 0.06}>
                  {w}
                </Word>
                {i < words.length - 1 && " "}
              </span>
            ))}
          </p>
          <motion.div className="mt-[6cqw] sm:mt-[7cqw]" style={{ opacity: buttonO, y: buttonY }}>
            <Link
              href="/gift-finder"
              onFocus={onFocus}
              data-shine={shine}
              className="env-shimmer group relative inline-flex items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-brand h-[39.3px] whitespace-nowrap px-[18px] text-[12.5px] sm:h-14 sm:px-8 sm:text-[15px] font-semibold tracking-[0.01em] text-white shadow-[0_10px_22px_-12px_rgba(46,103,165,0.6)] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_20px_36px_-12px_rgba(46,103,165,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffaf3]"
            >
              Take the 3-step quiz
            </Link>
          </motion.div>
          <motion.p className="absolute inset-x-0 bottom-[8cqw] font-display text-[5cqw] italic sm:text-[4.6cqw] text-brand-900/70 lg:text-[4.2cqw]" style={{ opacity: buttonO }}>
            With love, {brand.name} <span className="not-italic text-brand-500">♥</span>
          </motion.p>
        </div>
        {/* shadow the top half throws while it swings */}
        <motion.span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[rgba(29,53,87,0.5)] to-transparent" style={{ opacity: foldShade }} aria-hidden="true" />
      </div>

      {/* top half, front — the heading, centred in its half (visible once unfolded past 90°) */}
      <motion.div className={cn(paper, "top-0 origin-bottom rounded-t-[4px] [backface-visibility:hidden]")} style={{ transform: topFront, filter: topLight }}>
        <span className={cn(rule, "inset-x-[3.5cqw] bottom-0 top-[3.5cqw] border-x border-t")} aria-hidden="true" />
        {/* the crease */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5cqw] bg-gradient-to-t from-[rgba(29,53,87,0.07)] to-transparent" aria-hidden="true" />
        <div className="relative flex h-full items-center justify-center px-[9cqw] pt-[3.5cqw] text-center">
          <h2 id="gift-finder-heading" className="whitespace-nowrap font-display text-[7.6cqw] font-bold leading-[1.12] tracking-[-0.01em] text-brand-900">
            {HEADING.map((line, i) => (
              <MaskLine key={line} p={p} range={[0.75 + i * 0.03, 0.81 + i * 0.03]}>
                {i === 1 ? (
                  <>
                    We&apos;ll help you <em className="italic text-brand-500">pick.</em>
                  </>
                ) : (
                  line
                )}
              </MaskLine>
            ))}
          </h2>
        </div>
      </motion.div>

      {/* top half, outside — what you see while the card is folded */}
      <motion.div
        className={cn(paper, "bottom-0 origin-top rounded-b-[4px] [backface-visibility:hidden]")}
        style={{ transform: topBack, filter: outsideLight }}
        aria-hidden="true"
      >
      </motion.div>
    </div>
  );
}

/** Heading line that slides up from behind a clip mask and sharpens. */
function MaskLine({ p, range, children }: { p: MotionValue<number>; range: [number, number]; children: React.ReactNode }) {
  const t = useTransform(p, (v) => smooth(seg(v, range[0], range[1])));
  const y = useTransform(t, (v) => `${(1 - v) * 105}%`);
  const filter = useTransform(t, (v) => `blur(${(1 - v) * 6}px)`);
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span className="block" style={{ y, opacity: t, filter }}>
        {children}
      </motion.span>
    </span>
  );
}

/** Body word: soft rise + fade. */
function Word({ p, start, children }: { p: MotionValue<number>; start: number; children: React.ReactNode }) {
  const t = useTransform(p, (v) => smooth(seg(v, start, start + 0.035)));
  const y = useTransform(t, (v) => `${(1 - v) * 0.5}em`);
  return (
    <motion.span className="inline-block" style={{ opacity: t, y }}>
      {children}
    </motion.span>
  );
}
