"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/format";

/**
 * Sort dropdown styled like the rest of the site (pill trigger, rounded white menu, tick on the
 * current choice). Keyboard: Enter/Space/↓ opens, ↑/↓/Home/End move, Enter picks, Esc closes.
 */
export function SortMenu({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = options.find((o) => o.id === value) ?? options[0];

  const openMenu = () => {
    setActive(Math.max(0, options.findIndex((o) => o.id === value)));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    items.current[active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const pick = (i: number) => {
    onChange(options[i].id);
    setOpen(false);
    trigger.current?.focus();
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive((a) => (a === last ? 0 : a + 1)),
      ArrowUp: () => setActive((a) => (a === 0 ? last : a - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Escape: () => {
        setOpen(false);
        trigger.current?.focus();
      },
      Tab: () => setOpen(false),
    };
    if (keys[e.key]) {
      if (e.key !== "Tab") e.preventDefault();
      keys[e.key]();
    }
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu();
          }
        }}
        className={cn(
          "flex h-10 items-center gap-2 rounded-full bg-white pl-4 pr-3 text-sm ring-1 transition-colors",
          open ? "ring-brand-500" : "ring-line hover:ring-brand-300",
        )}
      >
        <span className="text-muted">Sort:</span>
        <span className="font-semibold text-brand-900">{current.label}</span>
        <ChevronDown className={cn("size-4 text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-label="Sort products"
          onKeyDown={onMenuKey}
          className="absolute right-0 z-30 mt-2 w-60 origin-top-right animate-fade-in rounded-2xl bg-white p-1.5 shadow-lift ring-1 ring-line"
        >
          {options.map((o, i) => {
            const selected = o.id === value;
            return (
              <button
                key={o.id}
                ref={(el) => {
                  items.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                tabIndex={i === active ? 0 : -1}
                onClick={() => pick(i)}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm outline-none transition-colors",
                  i === active ? "bg-brand-50" : "",
                  selected ? "font-semibold text-brand" : "text-ink",
                )}
              >
                {o.label}
                {selected && <Check className="size-4" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
