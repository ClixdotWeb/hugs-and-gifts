import { cn } from "@/lib/format";
import { CarouselControls } from "./CarouselControls";

/**
 * Horizontal scroll-snap carousel, rendered on the server.
 * The track scrolls natively (touch swipe, trackpad, and arrow keys when focused),
 * so only the small prev/next buttons need JavaScript — this keeps hydration cheap
 * on pages with many carousels (the homepage has 12).
 */
export function Carousel({
  children,
  label,
  itemClassName = "w-[44%] sm:w-[30%] lg:w-[calc((100%-6rem)/5)]",
  className,
}: {
  children: React.ReactNode[];
  label: string;
  itemClassName?: string;
  className?: string;
}) {
  const trackId = `carousel-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={cn("relative", className)} role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        id={trackId}
        tabIndex={0}
        aria-label={`${label} — scroll sideways or use arrow keys`}
        className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory grid-gap overflow-x-auto scroll-px-4 px-4 py-2 pb-4 sm:mx-0 sm:px-0 sm:scroll-px-0"
      >
        {children.map((child, i) => (
          <div key={i} className={cn("shrink-0 snap-start", itemClassName)} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${children.length}`}>
            {child}
          </div>
        ))}
      </div>
      <CarouselControls trackId={trackId} label={label} />
    </div>
  );
}
