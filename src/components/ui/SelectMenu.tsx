"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/format";

export interface SelectOption {
  value: string;
  label: string;
  /** small pill after the label, e.g. "New" */
  badge?: string;
}

/**
 * A dropdown in the site's own style (instead of the browser's native list): rounded panel,
 * soft shadow, blue highlight and a tick on the chosen option. Long lists get a search box.
 * Keyboard: ↑/↓ move, Enter picks, Esc closes, typing jumps to a match.
 */
export function SelectMenu({
  label,
  value,
  options,
  onChange,
  searchable = options.length > 10,
  align = "left",
  className,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  searchable?: boolean;
  /** which edge the open list lines up with (use "right" for a menu in a right-hand column) */
  align?: "left" | "right";
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);

  const current = options.find((o) => o.value === value);
  const shown = query ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase())) : options;

  const openMenu = () => {
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus();
  };
  const pick = (o: SelectOption) => {
    onChange(o.value);
    close();
  };

  // close on a tap outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // when it opens: focus the search box (or the list) and bring the chosen option into view
  useEffect(() => {
    if (!open) return;
    (searchable ? search.current : list.current)?.focus();
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "center" });
  }, [open, searchable]);

  // keep the highlighted option visible while moving with the keyboard
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(shown.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      close(e.key === "Escape");
    } else if (!searchable && e.key.length === 1) {
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      <span id={`${id}-label`} className="mb-2 block text-sm font-bold">
        {label}
      </span>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            openMenu();
          }
        }}
        className={cn(
          "flex h-12 w-full items-center justify-between gap-1.5 rounded-xl border bg-white px-3 text-left text-sm font-medium text-ink sm:text-[15px] transition-colors",
          open ? "border-brand ring-2 ring-brand/20" : "border-line hover:border-brand-300",
        )}
      >
        <span id={`${id}-value`} className="min-w-0 truncate">
          {current?.label ?? "Select"}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-brand transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open && (
        <div className={cn("absolute top-full z-40 mt-2 w-full min-w-[17.5rem]", align === "right" ? "right-0" : "left-0", " overflow-hidden rounded-2xl border border-brand-200 bg-white shadow-[0_18px_40px_-12px_rgba(29,53,87,0.28)]")}>
          {searchable && (
            <div className="border-b border-line p-2">
              <label className="relative block">
                <span className="sr-only">Search {label.toLowerCase()}</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  ref={search}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onKey}
                  placeholder={`Search ${label.toLowerCase()}`}
                  role="combobox"
                  aria-expanded
                  aria-controls={`${id}-list`}
                  aria-activedescendant={shown[active] ? `${id}-opt-${active}` : undefined}
                  className="h-10 w-full rounded-xl bg-surface pl-9 pr-3 text-sm placeholder:text-muted/80 focus:outline-none focus:ring-2 focus:ring-brand/20"
                />
              </label>
            </div>
          )}
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            tabIndex={-1}
            onKeyDown={searchable ? undefined : onKey}
            aria-activedescendant={!searchable && shown[active] ? `${id}-opt-${active}` : undefined}
            className="max-h-72 overflow-y-auto overscroll-contain p-1.5 focus:outline-none"
          >
            {shown.map((o, i) => {
              const selected = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={selected}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-[15px]",
                    selected ? "font-semibold text-brand" : "text-ink",
                    i === active && "bg-brand-50",
                  )}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  {o.badge && <Badge>{o.badge}</Badge>}
                  <Check className={cn("size-4 shrink-0 text-brand", !selected && "invisible")} aria-hidden="true" />
                </li>
              );
            })}
            {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted">No match for “{query}”</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand ring-1 ring-brand-200">{children}</span>;
}
