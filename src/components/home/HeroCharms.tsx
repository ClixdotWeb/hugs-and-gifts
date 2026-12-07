/**
 * Decorative "charms" floating around the hero copy: a polaroid, a gift box, a love-letter
 * envelope and a heart, plus twinkling sparkles and a few tiny hearts drifting upward.
 * Purely decorative (aria-hidden, no pointer events). Each charm is three nested layers:
 *   .hero-depth-front  → follows the pointer (vars from HeroParallax)
 *   .charm-pop         → springs in once, after the headline has risen
 *   .charm-float       → gentle endless bob + tilt
 * Everything stops under prefers-reduced-motion (see globals.css).
 */

type CharmProps = {
  className: string;
  delay: number;
  floatDelay?: number;
  depth?: number;
  children: React.ReactNode;
};

function Charm({ className, delay, floatDelay = 0, depth = 1, children }: CharmProps) {
  return (
    <div className={`hero-depth-front absolute ${className}`} style={{ "--depth": depth } as React.CSSProperties}>
      <div className="charm-pop" style={{ animationDelay: `${delay}ms` }}>
        <div className="charm-float" style={{ animationDelay: `${floatDelay}ms` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Polaroid() {
  return (
    <svg viewBox="0 0 100 120" className="size-full overflow-visible drop-shadow-[0_10px_18px_rgba(91,26,46,0.16)]">
      <defs>
        <linearGradient id="charm-photo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde5ec" />
          <stop offset="1" stopColor="#f9d6c4" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="96" height="116" rx="5" fill="#fff" />
      <rect x="9" y="9" width="82" height="76" rx="2" fill="url(#charm-photo)" />
      <circle cx="68" cy="30" r="9" fill="#fff" opacity="0.9" />
      <path d="M9 85 L9 66 L32 46 L52 64 L64 54 L91 78 L91 85 Z" fill="#f4afc6" />
      <path d="M9 85 L9 74 L28 62 L50 78 L70 68 L91 82 L91 85 Z" fill="#cf3a79" opacity="0.85" />
      <path d="M26 101 c6 -5 10 3 16 -1 s9 -4 14 0 s8 2 12 -1" fill="none" stroke="#f4afc6" strokeWidth="2.4" strokeLinecap="round" />
      {/* washi tape */}
      <rect x="34" y="-6" width="32" height="13" rx="1.5" fill="#f9ccda" opacity="0.85" transform="rotate(-4 50 0)" />
    </svg>
  );
}

function GiftBox() {
  return (
    <svg viewBox="0 0 100 100" className="size-full overflow-visible drop-shadow-[0_10px_18px_rgba(91,26,46,0.18)]">
      {/* bow */}
      <path d="M50 33 C 38 12, 18 16, 24 28 C 28 35, 42 35, 50 33 Z" fill="#f4afc6" stroke="#e27ba3" strokeWidth="1.5" />
      <path d="M50 33 C 62 12, 82 16, 76 28 C 72 35, 58 35, 50 33 Z" fill="#f4afc6" stroke="#e27ba3" strokeWidth="1.5" />
      {/* body + lid */}
      <rect x="15" y="44" width="70" height="48" rx="6" fill="#cf3a79" />
      <rect x="9" y="31" width="82" height="17" rx="5" fill="#a82d62" />
      {/* ribbon */}
      <rect x="45" y="31" width="10" height="61" fill="#fde5ec" />
      <rect x="15" y="44" width="70" height="4" fill="#5b1a2e" opacity="0.12" />
      <circle cx="50" cy="32" r="6" fill="#fde5ec" stroke="#e27ba3" strokeWidth="1.5" />
      {/* polka dots */}
      <circle cx="27" cy="62" r="2.6" fill="#fff" opacity="0.35" />
      <circle cx="35" cy="78" r="2.6" fill="#fff" opacity="0.35" />
      <circle cx="70" cy="60" r="2.6" fill="#fff" opacity="0.35" />
      <circle cx="74" cy="80" r="2.6" fill="#fff" opacity="0.35" />
    </svg>
  );
}

function Envelope() {
  return (
    <svg viewBox="0 0 100 72" className="size-full overflow-visible drop-shadow-[0_10px_18px_rgba(91,26,46,0.14)]">
      <rect x="2" y="2" width="96" height="68" rx="6" fill="#fff" />
      <path d="M4 8 L50 40 L96 8" fill="none" stroke="#f4afc6" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M4 66 L36 38 M96 66 L64 38" stroke="#fde5ec" strokeWidth="3" strokeLinecap="round" />
      {/* heart wax seal */}
      <path d="M50 52 C 38 43, 40 32, 47 33 C 49 33.4, 50 35, 50 36 C 50 35, 51 33.4, 53 33 C 60 32, 62 43, 50 52 Z" fill="#cf3a79" />
    </svg>
  );
}

function HeartShape({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 22" className={`size-full overflow-visible ${className}`}>
      <path d="M12 21 C 4 15, 0 10.5, 0 6.3 C 0 2.8, 2.7 0, 6 0 C 8.6 0, 10.6 1.5, 12 3.6 C 13.4 1.5, 15.4 0, 18 0 C 21.3 0, 24 2.8, 24 6.3 C 24 10.5, 20 15, 12 21 Z" fill="currentColor" />
      <ellipse cx="6.5" cy="5.5" rx="2.6" ry="1.6" fill="#fff" opacity="0.45" transform="rotate(-30 6.5 5.5)" />
    </svg>
  );
}

/** four-point twinkle star */
export function Sparkle({ className = "", delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={`charm-twinkle absolute ${className}`} style={{ animationDelay: `${delay}ms` }} aria-hidden="true">
      <path d="M12 0 C 13 8, 16 11, 24 12 C 16 13, 13 16, 12 24 C 11 16, 8 13, 0 12 C 8 11, 11 8, 12 0 Z" fill="currentColor" />
    </svg>
  );
}

const risingHearts = [
  { left: "6%", size: "size-3", delay: 0, dur: 11 },
  { left: "15%", size: "size-2", delay: 4500, dur: 13 },
  { left: "86%", size: "size-3", delay: 2000, dur: 12 },
  { left: "94%", size: "size-2", delay: 7000, dur: 14 },
  { left: "24%", size: "size-2.5", delay: 9000, dur: 12 },
  { left: "77%", size: "size-2.5", delay: 6000, dur: 13 },
];

export function HeroCharms() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      {/* polaroid: top-left */}
      <Charm className="left-[5%] top-[10.25rem] w-11 rotate-[-9deg] sm:left-[7%] sm:top-[26%] sm:w-24 lg:left-[9%] lg:w-28" delay={1100} depth={1.2}>
        <Polaroid />
      </Charm>

      {/* gift box: top-right */}
      <Charm className="right-[5%] top-[10rem] w-11 rotate-[8deg] sm:right-[7%] sm:top-[22%] sm:w-24 lg:right-[9%] lg:w-28" delay={1250} floatDelay={-1800} depth={1.4}>
        <GiftBox />
      </Charm>

      {/* envelope: lower-left (tablet/desktop only, phones have no side room) */}
      <Charm className="left-[10%] top-[66%] hidden w-20 rotate-[7deg] sm:block lg:left-[13%] lg:w-24" delay={1400} floatDelay={-3200} depth={0.8}>
        <Envelope />
      </Charm>

      {/* heart: lower-right */}
      <Charm className="right-[12%] top-[64%] hidden w-12 rotate-[-12deg] text-brand-300 sm:block lg:right-[15%] lg:w-14" delay={1550} floatDelay={-900} depth={1}>
        <HeartShape />
      </Charm>

      {/* scattered twinkles */}
      <Sparkle className="left-[19%] top-[20%] hidden size-4 text-brand-300 sm:block" delay={300} />
      <Sparkle className="right-[21%] top-[44%] hidden size-3 text-brand-500/60 sm:block" delay={1600} />
      <Sparkle className="left-[22%] top-[58%] hidden size-3 text-brand-300 sm:block" delay={2600} />
      <Sparkle className="right-[6%] top-[46%] hidden size-5 text-brand-200 lg:block" delay={900} />
      <Sparkle className="left-[16%] top-[14.5rem] size-2.5 text-brand-300 sm:hidden" delay={700} />
      <Sparkle className="right-[17%] top-[14rem] size-2 text-brand-500/60 sm:hidden" delay={1900} />

      {/* tiny hearts drifting up the sides */}
      {risingHearts.map((h, i) => (
        <span
          key={i}
          className={`charm-rise absolute bottom-[8%] text-brand-300/80 ${h.size} ${i > 3 ? "hidden sm:block" : ""}`}
          style={{ left: h.left, animationDelay: `${h.delay}ms`, animationDuration: `${h.dur}s` }}
        >
          <HeartShape />
        </span>
      ))}
    </div>
  );
}
