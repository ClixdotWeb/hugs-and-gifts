"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

/** Prev/next buttons for a server-rendered carousel track (found by id). */
export function CarouselControls({ trackId, label }: { trackId: string; label: string }) {
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  useEffect(() => {
    const el = document.getElementById(trackId);
    if (!el) return;
    const update = () => {
      setCanPrev(el.scrollLeft > 4);
      setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [trackId]);

  const scrollBy = (dir: 1 | -1) => {
    const el = document.getElementById(trackId);
    el?.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const cls =
    "absolute top-[38%] hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-lift ring-1 ring-line transition-opacity hover:text-brand disabled:opacity-0 sm:flex";
  return (
    <>
      <button type="button" onClick={() => scrollBy(-1)} disabled={!canPrev} aria-controls={trackId} aria-label={`Previous items in ${label}`} className={`${cls} -left-4`}>
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button type="button" onClick={() => scrollBy(1)} disabled={!canNext} aria-controls={trackId} aria-label={`Next items in ${label}`} className={`${cls} -right-4`}>
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </>
  );
}
