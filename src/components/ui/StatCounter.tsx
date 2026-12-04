"use client";

import { useEffect, useRef, useState } from "react";

/** Counts up from 0 to `value` the first time it scrolls into view. */
export function StatCounter({
  value,
  suffix = "",
  label,
  duration = 1600,
}: {
  value: number;
  suffix?: string;
  label: string;
  duration?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (reduce) {
          setDisplay(value);
          return;
        }
        const start = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setDisplay(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  const formatted = new Intl.NumberFormat("en-IN").format(display);
  return (
    <div ref={ref} className="text-center">
      <p className="whitespace-nowrap font-sans text-[22px] font-bold leading-none tabular-nums tracking-tight text-brand min-[400px]:text-2xl sm:text-[28px] lg:text-[34px]" aria-hidden="true">
        {formatted}
        {suffix}
      </p>
      <p className="sr-only">
        {new Intl.NumberFormat("en-IN").format(value)}
        {suffix} {label}
      </p>
      <p className="mt-2 text-xs font-medium text-muted sm:text-sm" aria-hidden="true">
        {label}
      </p>
    </div>
  );
}
