import Image from "next/image";
import { Clock } from "lucide-react";

/**
 * Compact banner for the finder quizzes, in the category-banner style: soft pink strip, slim photo
 * fading in on the right (desktop only), eyebrow, heading, one-line blurb and a note on quiz length.
 */
export function FinderBanner({
  eyebrow,
  title,
  blurb,
  image,
  note,
  className,
}: {
  eyebrow: string;
  title: string;
  blurb: string;
  image: string;
  note: string;
  className?: string;
}) {
  return (
    <div className={`relative isolate grid overflow-hidden rounded-3xl bg-gradient-to-br from-brand-50 via-white to-brand-100 ring-1 ring-brand-200 md:grid-cols-[1fr_minmax(0,22rem)] ${className ?? ""}`}>
      {/* slim photo strip on the right from md; hidden on phones to keep the banner short */}
      <div className="relative hidden md:order-2 md:block">
        <Image src={image} alt="" fill preload sizes="22rem" className="object-cover" />
        <span className="absolute inset-0 bg-gradient-to-r from-brand-50 via-brand-50/20 to-transparent" aria-hidden="true" />
      </div>

      <div className="relative flex flex-col justify-center px-5 py-5 sm:px-8 sm:py-7 md:pl-10">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1.5 font-heading text-2xl font-bold leading-[1.15] sm:text-[28px] lg:text-[34px]">{title}</h1>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
          <p className="text-[14px] leading-relaxed text-muted sm:text-[15px]">{blurb}</p>
          <p className="inline-flex h-8 w-fit shrink-0 items-center gap-1.5 rounded-full bg-white/90 px-3 text-[13px] font-semibold text-brand-900 ring-1 ring-brand-200">
            <Clock className="size-3.5 text-brand-500" aria-hidden="true" />
            {note}
          </p>
        </div>
      </div>
    </div>
  );
}
