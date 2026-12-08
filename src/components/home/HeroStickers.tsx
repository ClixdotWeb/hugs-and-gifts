/**
 * Die-cut "stickers" for the hero: bright little illustrations with a thick white border and a soft
 * shadow (the border comes from the .sticker filter in globals.css, so every shape gets it).
 * Each sticker pops on with a bounce (.sticker-pop), then wiggles gently (.sticker-wiggle).
 * Purely decorative.
 */

export type StickerName = "love" | "heart" | "hat" | "birthday" | "smiley" | "cake" | "daisy" | "sparkle" | "gift";

const F = "var(--font-brand), Georgia, serif";

function Art({ name }: { name: StickerName }) {
  switch (name) {
    case "love":
      return (
        <svg viewBox="0 0 120 70" className="size-full overflow-visible">
          <text x="60" y="50" textAnchor="middle" fontFamily={F} fontWeight="900" fontSize="46" fill="#3d7bbf" stroke="#24538a" strokeWidth="3" paintOrder="stroke" letterSpacing="-1">
            LOVE
          </text>
        </svg>
      );
    case "heart":
      return (
        <svg viewBox="0 0 100 90" className="size-full overflow-visible">
          <path d="M8 74 L92 14" stroke="#c9b9a3" strokeWidth="4" strokeLinecap="round" />
          <path d="M92 14 l-14 2 l6 8 Z" fill="#c9b9a3" />
          <path d="M14 70 l-8 10 M18 74 l-6 11" stroke="#a8cdee" strokeWidth="4" strokeLinecap="round" />
          <path d="M50 78 C 18 58, 8 40, 14 26 C 20 12, 40 12, 50 28 C 60 12, 80 12, 86 26 C 92 40, 82 58, 50 78 Z" fill="#f2545b" />
          <ellipse cx="30" cy="30" rx="7" ry="4" fill="#fff" opacity="0.5" transform="rotate(-35 30 30)" />
        </svg>
      );
    case "hat":
      return (
        <svg viewBox="0 0 80 100" className="size-full overflow-visible">
          <path d="M40 8 L72 88 L8 88 Z" fill="#5b8fd6" />
          <path d="M28 38 L52 38 M20 58 L60 58 M13 76 L67 76" stroke="#ffd54f" strokeWidth="7" strokeLinecap="round" />
          <circle cx="40" cy="8" r="8" fill="#3d7bbf" />
          <path d="M6 90 Q 40 98 74 90" stroke="#a8cdee" strokeWidth="6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "birthday":
      return (
        <svg viewBox="0 0 130 80" className="size-full overflow-visible">
          <ellipse cx="65" cy="40" rx="62" ry="36" fill="#dfeaff" stroke="#3d6fc2" strokeWidth="3" />
          <text x="65" y="36" textAnchor="middle" fontFamily={F} fontStyle="italic" fontWeight="700" fontSize="20" fill="#3d6fc2">
            Happy
          </text>
          <text x="65" y="58" textAnchor="middle" fontFamily={F} fontStyle="italic" fontWeight="700" fontSize="20" fill="#3d6fc2">
            Birthday
          </text>
        </svg>
      );
    case "smiley":
      return (
        <svg viewBox="0 0 80 80" className="size-full overflow-visible">
          <circle cx="40" cy="40" r="36" fill="#ffe066" />
          <circle cx="28" cy="33" r="4.5" fill="#3b2a1a" />
          <circle cx="52" cy="33" r="4.5" fill="#3b2a1a" />
          <path d="M24 47 Q 40 62 56 47" stroke="#3b2a1a" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="46" r="5" fill="#a8cdee" opacity="0.7" />
          <circle cx="60" cy="46" r="5" fill="#a8cdee" opacity="0.7" />
        </svg>
      );
    case "cake":
      return (
        <svg viewBox="0 0 80 100" className="size-full overflow-visible">
          <rect x="37" y="10" width="6" height="22" rx="2" fill="#5b8fd6" />
          <path d="M40 0 C 46 6, 45 11, 40 12 C 35 11, 34 6, 40 0 Z" fill="#ffb02e" />
          <rect x="8" y="34" width="64" height="58" rx="10" fill="#ffd54f" />
          <path d="M8 46 Q 18 56 24 46 Q 32 56 40 46 Q 48 56 56 46 Q 64 56 72 46 L72 40 Q 72 34 66 34 L14 34 Q 8 34 8 40 Z" fill="#f2f8fd" />
          <circle cx="22" cy="72" r="3" fill="#3d7bbf" />
          <circle cx="40" cy="80" r="3" fill="#5b8fd6" />
          <circle cx="58" cy="70" r="3" fill="#3d7bbf" />
        </svg>
      );
    case "daisy":
      return (
        <svg viewBox="0 0 90 90" className="size-full overflow-visible">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx="45" cy="20" rx="11" ry="19" fill="#b9d8f3" transform={`rotate(${a} 45 45)`} />
          ))}
          <circle cx="45" cy="45" r="13" fill="#ffc83d" />
        </svg>
      );
    case "sparkle":
      return (
        <svg viewBox="0 0 60 60" className="size-full overflow-visible">
          <path d="M30 2 C 33 20, 40 27, 58 30 C 40 33, 33 40, 30 58 C 27 40, 20 33, 2 30 C 20 27, 27 20, 30 2 Z" fill="#6fa3d6" />
        </svg>
      );
    case "gift":
      return (
        <svg viewBox="0 0 90 90" className="size-full overflow-visible">
          <rect x="12" y="38" width="66" height="46" rx="6" fill="#3d7bbf" />
          <rect x="7" y="26" width="76" height="16" rx="5" fill="#2e67a5" />
          <rect x="40" y="26" width="10" height="58" fill="#ffd54f" />
          <path d="M45 27 C 34 6, 14 12, 22 24 C 26 30, 38 29, 45 27 Z M45 27 C 56 6, 76 12, 68 24 C 64 30, 52 29, 45 27 Z" fill="#ffd54f" />
        </svg>
      );
  }
}

/** One sticker. `size` is its width in px (or any CSS length); `tilt` in degrees; `delay` in ms. */
export function Sticker({
  name,
  size,
  tilt = 0,
  delay = 0,
  className = "",
  style,
}: {
  name: StickerName;
  size: number | string;
  tilt?: number;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className={`pointer-events-none absolute block ${className}`} style={{ width: size, ...style }} aria-hidden="true">
      <span className="sticker-pop block" style={{ animationDelay: `${delay}ms`, rotate: `${tilt}deg` }}>
        <span className="sticker-wiggle block" style={{ animationDelay: `${-delay * 3}ms` }}>
          <span className="sticker block">
            <Art name={name} />
          </span>
        </span>
      </span>
    </span>
  );
}

/**
 * Tablet/desktop: stickers scattered in the free space round the copy (left and right of it,
 * clear of the text). They drift gently with the pointer (--px/--py come from HeroParallax).
 */
export function DesktopStickers() {
  const s = (min: number, vw: number, max: number) => `clamp(${min}px, ${vw}vw, ${max}px)`;
  return (
    <div
      className="pointer-events-none absolute inset-0 hidden sm:block"
      style={{ transform: "translate(calc(var(--px, 0) * 14px), calc(var(--py, 0) * 10px))" }}
      aria-hidden="true"
    >
      {/* left side */}
      <Sticker name="love" size={s(100, 10, 160)} tilt={-14} delay={700} className="left-[7%] top-[19%]" />
      <Sticker name="hat" size={s(46, 4.6, 74)} tilt={-16} delay={820} className="left-[22%] top-[13%]" />
      <Sticker name="daisy" size={s(58, 5.8, 92)} tilt={0} delay={940} className="left-[3.5%] top-[50%]" />
      <Sticker name="heart" size={s(72, 7.4, 116)} tilt={-8} delay={1060} className="bottom-[12%] left-[13%]" />
      <Sticker name="gift" size={s(44, 4.4, 70)} tilt={10} delay={1180} className="bottom-[7%] left-[27%]" />
      {/* right side */}
      <Sticker name="sparkle" size={s(26, 2.6, 42)} tilt={0} delay={760} className="right-[22%] top-[14%]" />
      <Sticker name="smiley" size={s(54, 5.4, 86)} tilt={12} delay={880} className="right-[9%] top-[17%]" />
      <Sticker name="birthday" size={s(108, 11, 176)} tilt={-10} delay={1000} className="right-[5%] top-[49%]" />
      <Sticker name="cake" size={s(56, 5.6, 90)} tilt={8} delay={1120} className="bottom-[11%] right-[16%]" />
    </div>
  );
}

/** Phones: a smaller set in the free space around the copy. */
export function MobileStickers() {
  return (
    <div className="pointer-events-none absolute inset-0 sm:hidden" aria-hidden="true">
      <Sticker name="love" size={64} tilt={-14} delay={500} className="left-[4%] top-[8.6rem]" />
      <Sticker name="smiley" size={40} tilt={10} delay={650} className="right-[6%] top-[8.4rem]" />
      <Sticker name="heart" size={50} tilt={-8} delay={800} className="bottom-[1.2rem] left-[7%]" />
      <Sticker name="cake" size={38} tilt={8} delay={950} className="bottom-[1rem] right-[9%]" />
      <Sticker name="sparkle" size={20} tilt={0} delay={1100} className="right-[24%] top-[11.6rem]" />
    </div>
  );
}
