import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { brand } from "@/config/brand";

const reviews = brand.stats.find((s) => s.label.toLowerCase().includes("review"));
const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

/**
 * Homepage hero, cinematic editorial style: one full-bleed photo — a gift wrapped in blue tissue,
 * tied with navy satin ribbon, in soft window light (public/pictures/hero-blue-gift.jpg, from
 * Pexels, free licence: pexels.com/photo/1178562).
 * - The photo settles in on load (.hero-photo), then drifts in a very slow zoom (.hero-kenburns).
 * - Copy is centred over the clean blue paper in the lower half; the bow frames it from above.
 *   Large light white headline (one line on desktop), one short line, one white pill button.
 * - An editorial detail bar runs along the bottom: craft line (left), scroll cue (centre),
 *   rating (right) on desktop.
 * Navy shading from the bottom keeps the white type crisp. The floating nav pill overlaps the top.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="-mt-[4.75rem] px-2 pt-2 sm:-mt-[5.25rem] sm:px-3 sm:pt-3">
      <div className="relative isolate flex min-h-[max(560px,82svh)] flex-col overflow-hidden rounded-[24px] bg-[#3f6f8f] sm:min-h-[max(680px,calc(100svh-0.75rem))] sm:rounded-[32px]">
        {/* the photo: settles in, then drifts in a very slow zoom */}
        <div className="hero-photo absolute inset-0 -z-20" aria-hidden="true">
          <div className="hero-kenburns absolute inset-0">
            <Image
              src="/pictures/hero-blue-gift.jpg"
              alt=""
              fill
              preload
              sizes="100vw"
              className="object-cover object-[64%_32%] sm:object-[60%_40%] lg:object-[50%_45%]"
            />
          </div>
        </div>

        {/* navy shading: light at the top (behind the nav), deeper from the bottom (behind the copy) */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(10,22,40,0.18)_0%,rgba(10,22,40,0)_20%,rgba(10,22,40,0)_38%,rgba(10,22,40,0.42)_68%,rgba(10,22,40,0.7)_100%)]"
          aria-hidden="true"
        />

        {/* Copy: centred, in the lower half over the clean blue paper */}
        <div className="relative flex flex-1 flex-col items-center justify-end px-6 pb-9 pt-28 text-center text-white sm:px-10 sm:pb-16 lg:pb-32">
          <p className="rise text-[10.5px] font-semibold uppercase tracking-[0.3em] text-white/80 sm:text-[11px] sm:tracking-[0.42em]" style={{ animationDelay: "60ms" }}>
            Est. {brand.foundedYear}<span className="max-sm:hidden"> · Personalised gifts</span>
          </p>

          <h1
            id="hero-title"
            className="rise mt-3 font-display text-[38px] font-light leading-[1.02] tracking-[-0.025em] text-white [text-shadow:0_2px_30px_rgba(10,22,40,0.35)] min-[400px]:text-[42px] min-[480px]:text-[46px] sm:mt-5 sm:leading-[0.96] sm:text-[76px] lg:whitespace-nowrap lg:text-[64px] xl:text-[80px] 2xl:text-[96px]"
            style={{ animationDelay: "160ms" }}
          >
            Gifts that feel <br className="lg:hidden" />
            like a{" "}
            <span className="relative inline-block">
              <em className="font-normal italic text-[#cfe6fa]">hug.</em>
              {/* hand-drawn underline that draws itself in */}
              <svg viewBox="0 0 200 24" preserveAspectRatio="none" className="absolute -bottom-[0.1em] left-[2%] h-[0.14em] w-[92%] overflow-visible text-[#cfe6fa]/80" aria-hidden="true">
                <path className="hero-draw" pathLength={1} d="M3 15 C 45 5, 95 4, 140 9 S 190 16, 197 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="rise mt-4 max-w-[19rem] text-balance text-[14.5px] leading-relaxed text-white/85 sm:mt-6 sm:max-w-[30rem] sm:text-[17px]" style={{ animationDelay: "280ms" }}>
            Your photos, printed, framed and wrapped by hand in our studio.
          </p>

          <Link
            href="/category/popular-products"
            className="rise group mt-7 inline-flex h-12 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[14.5px] font-semibold text-brand-900 shadow-[0_14px_40px_-14px_rgba(10,22,40,0.6)] transition-colors hover:bg-brand-50 sm:mt-9 sm:h-14 sm:pl-8 sm:text-[15px]"
            style={{ animationDelay: "400ms" }}
          >
            Start personalising
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white transition-transform duration-300 group-hover:translate-x-0.5 sm:size-10" aria-hidden="true">
              <ArrowRight className="size-4" />
            </span>
          </Link>
        </div>

        {/* editorial detail bar along the bottom (desktop): craft line · scroll cue · rating */}
        <div
          className="rise pointer-events-none absolute inset-x-0 bottom-0 hidden items-end justify-between px-14 pb-8 text-[11px] font-semibold uppercase tracking-[0.36em] text-white/75 lg:flex xl:px-16"
          style={{ animationDelay: "560ms" }}
        >
          <span>Printed · Framed · Packed by hand</span>
          <span className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.4em]" aria-hidden="true">
            Scroll
            <span className="hero-scroll-cue block h-8 w-px overflow-hidden bg-white/25" />
          </span>
          <span className="flex items-center gap-2 normal-case tracking-[0.08em]">
            <Star className="size-3.5 fill-white text-white" aria-hidden="true" />
            <span>
              <b className="font-bold text-white">4.8</b> · {reviews ? `${fmt(reviews.value)}${reviews.suffix}` : "thousands of"} reviews
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
