import Image from "next/image";

/**
 * A soft pink ribbon running full width along the bottom of the hero, as a gentle divider before
 * "Shop by Category". Kept faint (30% opacity) so it decorates without cluttering.
 * On tablet/desktop it overlaps the hero's soft bottom fade; on phones it starts where the hero
 * ends, so it never touches the trust line.
 *
 * The ribbon photo (rbbn.jpg) is mostly bow, so it sits at the left at its natural shape and the
 * straight band carries on to the right edge by repeating rbbn-band.jpg: one exact 57px repeat of
 * the band's pattern cut from the photo, so it continues seamlessly at any screen width.
 * mix-blend-multiply drops the photo's white background over the hero's soft fade.
 */
export function RibbonDivider() {
  return (
    <div
      className="pointer-events-none relative z-10 mb-2 mt-4 flex h-[52px] items-center opacity-30 mix-blend-multiply sm:mb-8 sm:mt-6 sm:h-[92px] lg:h-[112px]"
      aria-hidden="true"
    >
      <Image src="/pictures/rbbn-blue.jpg" alt="" width={733} height={221} sizes="400px" loading="eager" className="h-full w-auto shrink-0" />
      <div className="-ml-px h-full flex-1 bg-[url(/pictures/rbbn-band-blue.jpg)] bg-[length:auto_100%] bg-repeat-x" />
    </div>
  );
}
