import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { brand } from "@/config/brand";
import { HeroParallax } from "./HeroParallax";

const reviews = brand.stats.find((s) => s.label.toLowerCase().includes("review"));
const fmt = (n: number) => new Intl.NumberFormat("en-IN").format(n);

/**
 * Homepage hero: the copy sits dead centre of a full-height section over a soft blush glow,
 * framed by fine concentric rings. Text rises in (`.rise`), the underline under "hug" draws
 * itself, and on desktop the rings drift a little with the pointer (HeroParallax).
 * The floating nav pill overlaps the top of this section (negative top margin).
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="-mt-[4.75rem] sm:-mt-[5.25rem]">
      <HeroParallax className="relative isolate flex items-center justify-center overflow-hidden bg-[radial-gradient(90%_75%_at_50%_42%,#f8d9e4_0%,#fcecf1_45%,#fff_88%)] sm:min-h-[max(680px,100svh)]">
        {/* ambient light: two soft glows drifting slowly */}
        <div className="hero-glow pointer-events-none absolute -left-32 top-24 -z-10 size-[30rem] rounded-full bg-[#fbd0de]/60 blur-3xl" aria-hidden="true" />
        <div className="hero-glow-2 pointer-events-none absolute -right-40 top-10 -z-10 size-[34rem] rounded-full bg-[#f6e3d6]/70 blur-3xl" aria-hidden="true" />

        {/* fine concentric rings behind the headline, one dashed ring turning very slowly */}
        <div className="hero-depth-back pointer-events-none absolute left-1/2 top-[52%] -z-10 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
          <div className="size-[36rem] rounded-full border border-brand-200/50 sm:size-[54rem]" />
          <div className="absolute inset-[12%] rounded-full border border-brand-200/40" />
          <div className="hero-spin absolute inset-[-9%] rounded-full border border-dashed border-brand-300/35" />
        </div>

        {/* melt the glow and rings into the white page, so there is no edge where the hero ends */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[45%] bg-[linear-gradient(to_bottom,rgba(255,255,255,0)_0%,rgba(255,255,255,0.6)_40%,rgba(255,255,255,0.92)_72%,#fff_100%)]"
          aria-hidden="true"
        />

        {/* Copy */}
        <div className="relative mx-auto flex w-full max-w-[1040px] flex-col items-center px-5 pb-16 pt-[7.5rem] text-center sm:gap-7 sm:self-auto sm:px-10 sm:pb-[3.75rem] sm:pt-32">
          <p className="rise flex items-center justify-center gap-2 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700 min-[400px]:gap-2.5 min-[400px]:text-[11px] sm:gap-3 sm:text-[12px] sm:tracking-[0.3em]" style={{ animationDelay: "60ms" }}>
            <span className="-mr-[0.14em] sm:-mr-[0.3em]">Personalised gifts</span>
            <Heart className="size-[1.1em] shrink-0 fill-current text-brand-500" aria-hidden="true" />
            <span className="-mr-[0.14em] sm:-mr-[0.3em]">Made in our studio</span>
          </p>

          {/* headline, copy, buttons and rating: one evenly spaced group */}
          <div className="mt-[4.5rem] flex flex-col items-center gap-5 sm:mt-0 sm:gap-7">

          <h1
            id="hero-title"
            className="rise font-display text-[38px] font-bold leading-[1.06] min-[400px]:text-[42px] min-[480px]:text-[48px] tracking-[-0.02em] text-brand-900 sm:text-[66px] xl:text-[80px]"
            style={{ animationDelay: "160ms" }}
          >
            Gifts that feel <br className="xl:hidden" />
            like a{" "}
            <span className="relative inline-block">
              <em className="italic text-brand-500">hug.</em>
              {/* hand-drawn underline that draws itself in */}
              <svg viewBox="0 0 200 24" preserveAspectRatio="none" className="absolute -bottom-[0.12em] left-[2%] h-[0.22em] w-[92%] overflow-visible text-brand-300" aria-hidden="true">
                <path className="hero-draw" pathLength={1} d="M3 15 C 45 5, 95 4, 140 9 S 190 16, 197 8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="rise max-w-[22rem] text-balance text-[14.5px] leading-[1.65] text-[#5e3a46] min-[480px]:max-w-[26rem] min-[480px]:text-[15.5px] sm:max-w-[30rem] sm:text-[18px] sm:leading-[1.7]" style={{ animationDelay: "280ms" }}>
            Your photos, printed, framed and packed by hand in our studio, and on their way to you in days.
          </p>

          <div className="rise flex justify-center gap-2.5 sm:gap-4" style={{ animationDelay: "400ms" }}>
            <Link href="/category/popular-products" className="btn-primary h-11 whitespace-nowrap px-5 text-[14px] sm:h-14 sm:min-w-[13rem] sm:px-8 sm:text-[15px]">
              Start personalising
            </Link>
            <Link
              href="/gift-finder"
              className="btn h-11 whitespace-nowrap bg-white/70 px-5 text-[14px] text-brand-900 ring-1 ring-brand-900/20 backdrop-blur hover:bg-white hover:ring-brand-900/35 sm:h-14 sm:min-w-[13rem] sm:px-8 sm:text-[15px]"
            >
              Find a gift
            </Link>
          </div>

          {/* quiet trust line instead of floating cards */}
          <p className="rise flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-[12.5px] text-[#5e3a46] sm:text-sm" style={{ animationDelay: "520ms" }}>
            <span className="inline-flex items-center gap-1.5">
              <span className="flex" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="size-3.5 fill-brand-500 text-brand-500" />
                ))}
              </span>
              <span>
                <b className="font-bold text-brand-900">4.8</b> from {reviews ? `${fmt(reviews.value)}${reviews.suffix}` : "thousands of"} reviews
              </span>
            </span>
            <span className="hidden size-1 rounded-full bg-brand-300 min-[480px]:block" aria-hidden="true" />
            <span>Free delivery over ₹{brand.freeShippingThreshold}</span>
          </p>
          </div>
        </div>
      </HeroParallax>
    </section>
  );
}
