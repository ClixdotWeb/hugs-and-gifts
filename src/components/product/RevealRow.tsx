"use client";

import { useEffect, useRef, useState } from "react";

/** A list item that gets `data-shown` once it scrolls into view, so its children can animate in (see .detail-row in globals.css). */
export function RevealRow({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLLIElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <li ref={ref} data-shown={shown || undefined} className={`detail-row ${className ?? ""}`}>
      {children}
    </li>
  );
}
