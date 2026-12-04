"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn, formatINR } from "@/lib/format";

interface Suggestion {
  slug: string;
  name: string;
  image: string;
  price: number;
  category: string;
}

/** Search input with live suggestions (combobox pattern), backed by /api/search. */
export function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=6`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: Suggestion[] };
        setResults(data.results);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted */
      }
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const showList = open && q.trim().length >= 2;

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <form
      ref={wrapRef}
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && results[active]) return go(`/product/${results[active].slug}`);
        if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search products
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id={`${listId}-input`}
        type="search"
        autoFocus={autoFocus}
        autoComplete="off"
        placeholder="Search frames, mugs, phone cases…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (e.target.value.trim().length < 2) setResults([]);
        }}
        onFocus={() => results.length && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(-1, a - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
        className="h-10 w-full rounded-full border border-line bg-surface pl-9 pr-9 text-sm placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {q && (
        <button
          type="button"
          onClick={() => {
            setQ("");
            setResults([]);
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-line"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
      {showList && (
        <div className="absolute left-0 right-0 top-12 z-50 animate-fade-in overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <ul id={listId} role="listbox" aria-label="Product suggestions">
            {results.map((r, i) => (
              <li key={r.slug} id={`${listId}-opt-${i}`} role="option" aria-selected={i === active}>
                <Link
                  href={`/product/${r.slug}`}
                  onClick={() => setOpen(false)}
                  className={cn("flex items-center gap-3 px-3 py-2 hover:bg-surface", i === active && "bg-surface")}
                >
                  <Image src={r.image} alt="" width={44} height={44} className="rounded-md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{r.name}</span>
                    <span className="block text-xs text-muted">{r.category}</span>
                  </span>
                  <span className="text-sm font-semibold">{formatINR(r.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">No matches yet. Press Enter to search everything.</p>
          ) : (
            <Link
              href={`/search?q=${encodeURIComponent(q.trim())}`}
              onClick={() => setOpen(false)}
              className="block border-t border-line px-4 py-2.5 text-sm font-semibold text-brand hover:bg-surface"
            >
              See all results for “{q.trim()}”
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
