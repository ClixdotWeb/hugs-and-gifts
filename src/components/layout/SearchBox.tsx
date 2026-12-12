"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock, LayoutGrid, Search, TrendingUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn, formatINR } from "@/lib/format";

interface Suggestion {
  slug: string;
  name: string;
  image: string;
  price: number;
  category: string;
}
interface Group {
  label: string;
  href: string;
  count: number;
  kind: "category" | "type";
}

const POPULAR = ["Photo frames", "Mugs", "Name pencils", "Phone cases", "Calendars", "Keychains", "Water bottles", "Wall clocks"];
const RECENT_KEY = "hg-recent-searches";

/** the letters typed, in bold, wherever a word starts with them */
function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(^|[^a-z0-9])(${terms.join("|")})`, "gi");
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const start = (m.index ?? 0) + m[1].length;
    parts.push(text.slice(last, start));
    parts.push(
      <mark key={start} className="bg-transparent font-bold text-brand-900">
        {m[2]}
      </mark>,
    );
    last = start + m[2].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/**
 * Search with live suggestions (combobox). From the first letter it shows the categories and
 * product types that match and the best products, with the typed letters in bold; an empty box
 * shows recent and popular searches. Arrow keys move through everything, Enter opens it.
 * `variant="band"` is the large homepage search; the default is the compact header search.
 */
export function SearchBox({ className, autoFocus, variant = "compact", placeholder }: { className?: string; autoFocus?: boolean; variant?: "compact" | "band"; placeholder?: string }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // recent searches live in this browser (read once; the list only shows after you focus the box)
  const [recent, setRecent] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 5);
    } catch {
      return [];
    }
  });
  const wrapRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const band = variant === "band";
  const term = q.trim();

  // suggestions from the first letter, a beat after typing stops
  useEffect(() => {
    if (!term) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: Suggestion[]; groups: Group[]; total: number };
        setResults(data.results);
        setGroups(data.groups);
        setTotal(data.total);
        setActive(-1);
        setLoading(false);
      } catch {
        /* aborted: a newer request is on its way */
      }
    }, 90);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, term]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const remember = (text: string) => {
    const next = [text, ...recent.filter((r) => r.toLowerCase() !== text.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const go = (href: string, remembered?: string) => {
    if (remembered) remember(remembered);
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    router.push(href);
  };
  const searchFor = (text: string) => go(`/search?q=${encodeURIComponent(text)}`, text);

  // one flat list for the keyboard: suggestions while typing, recent + popular when empty
  const items: { id: string; run: () => void }[] = term
    ? [
        ...groups.map((g) => ({ id: `g-${g.href}`, run: () => go(g.href, term) })),
        ...results.map((r) => ({ id: `p-${r.slug}`, run: () => go(`/product/${r.slug}`, term) })),
        ...(total ? [{ id: "all", run: () => searchFor(term) }] : []),
      ]
    : [...recent.map((r) => ({ id: `r-${r}`, run: () => searchFor(r) })), ...POPULAR.map((p) => ({ id: `t-${p}`, run: () => searchFor(p) }))];
  const idx = (id: string) => items.findIndex((it) => it.id === id);
  const optProps = (id: string) => {
    const i = idx(id);
    return { id: `${listId}-${i}`, role: "option" as const, "aria-selected": i === active, onMouseEnter: () => setActive(i), onMouseDown: (e: React.MouseEvent) => e.preventDefault(), onClick: () => items[i]?.run() };
  };
  const showList = open && (term ? true : recent.length + POPULAR.length > 0);

  return (
    <form
      ref={wrapRef}
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (active >= 0 && items[active]) return items[active].run();
        if (term) searchFor(term);
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search products
      </label>
      <div className={cn("flex items-center", band ? "rounded-full bg-brand-50 p-1.5 ring-1 ring-brand-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-300" : "relative")}>
        {!band && <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />}
        <input
          ref={inputRef}
          id={`${listId}-input`}
          type="search"
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder ?? (band ? "Search for photo frames, mugs, name pencils…" : "Search frames, mugs, phone cases…")}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) {
              setResults([]);
              setGroups([]);
              setTotal(0);
            }
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            } else if (e.key === "Escape") {
              setOpen(false);
              setActive(-1);
            }
          }}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className={cn(
            "w-full min-w-0 [&::-webkit-search-cancel-button]:hidden",
            band
              ? "h-11 flex-1 bg-transparent px-4 text-[15px] text-ink placeholder:text-muted/80 focus:outline-none sm:h-12"
              : "h-10 rounded-full border border-line bg-surface pl-9 pr-9 text-sm placeholder:text-muted focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20",
          )}
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setResults([]);
              setGroups([]);
              setTotal(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className={cn("rounded-full p-1.5 text-muted hover:bg-line", band ? "mr-1" : "absolute right-2 top-1/2 -translate-y-1/2 p-1")}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        {band && (
          <button type="submit" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white transition-colors hover:bg-brand-700 sm:size-12" aria-label="Search">
            <Search className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {showList && (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 animate-fade-in overflow-hidden rounded-2xl border border-line bg-white text-left shadow-[0_24px_60px_-20px_rgba(29,53,87,0.35)]",
            band ? "top-[calc(100%+0.5rem)]" : "top-12",
          )}
        >
          <ul id={listId} role="listbox" aria-label="Search suggestions" className="max-h-[min(70vh,560px)] overflow-y-auto overscroll-contain py-2">
            {!term ? (
              <>
                {recent.length > 0 && (
                  <>
                    <li role="presentation" className="flex items-center justify-between px-4 pb-1 pt-1">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Recent searches</span>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setRecent([]);
                          localStorage.removeItem(RECENT_KEY);
                        }}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Clear
                      </button>
                    </li>
                    {recent.map((r) => (
                      <li key={r} {...optProps(`r-${r}`)} className={cn("flex cursor-pointer items-center gap-3 px-4 py-2 text-sm text-ink", idx(`r-${r}`) === active && "bg-surface")}>
                        <Clock className="size-4 shrink-0 text-muted" aria-hidden="true" />
                        {r}
                      </li>
                    ))}
                  </>
                )}
                <li role="presentation" className="px-4 pb-2 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                  Popular searches
                </li>
                <li role="presentation" className="flex flex-wrap gap-2 px-4 pb-2">
                  {POPULAR.map((p) => (
                    <span
                      key={p}
                      {...optProps(`t-${p}`)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 transition-colors",
                        idx(`t-${p}`) === active ? "bg-brand text-white ring-brand" : "bg-brand-50 text-brand-900 ring-brand-200 hover:bg-brand-100",
                      )}
                    >
                      <TrendingUp className="size-3.5" aria-hidden="true" />
                      {p}
                    </span>
                  ))}
                </li>
              </>
            ) : (
              <>
                {groups.length > 0 && (
                  <>
                    <li role="presentation" className="px-4 pb-1 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                      Categories
                    </li>
                    {groups.map((g) => (
                      <li key={g.href} {...optProps(`g-${g.href}`)} className={cn("flex cursor-pointer items-center gap-3 px-4 py-2", idx(`g-${g.href}`) === active && "bg-surface")}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand ring-1 ring-brand-200">
                          <LayoutGrid className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">
                          <Highlight text={g.label} query={term} />
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          {g.count} {g.count === 1 ? "design" : "designs"}
                        </span>
                      </li>
                    ))}
                  </>
                )}
                {results.length > 0 && (
                  <li role="presentation" className={cn("px-4 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted", groups.length ? "mt-1 border-t border-line pt-3" : "pt-1")}>
                    Products
                  </li>
                )}
                {results.map((r) => (
                  <li key={r.slug} {...optProps(`p-${r.slug}`)} className={cn("flex cursor-pointer items-center gap-3 px-4 py-2", idx(`p-${r.slug}`) === active && "bg-surface")}>
                    <Image src={r.image} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-line" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">
                        <Highlight text={r.name} query={term} />
                      </span>
                      <span className="block text-xs text-muted">{r.category}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatINR(r.price)}</span>
                  </li>
                ))}
                {!loading && total === 0 && groups.length === 0 && (
                  <li role="presentation" className="px-4 py-4 text-sm text-muted">
                    No products match “{term}”. Try another word, like <b className="text-ink">frame</b> or <b className="text-ink">mug</b>.
                  </li>
                )}
                {total > 0 && (
                  <li {...optProps("all")} className={cn("mt-1 flex cursor-pointer items-center justify-between border-t border-line px-4 py-3 text-sm font-semibold text-brand", idx("all") === active && "bg-surface")}>
                    See all {total} {total === 1 ? "result" : "results"} for “{term}”
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </li>
                )}
              </>
            )}
          </ul>
        </div>
      )}
    </form>
  );
}
