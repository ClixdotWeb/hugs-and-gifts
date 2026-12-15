"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { Check, Copy, Search, Trash2, Upload } from "lucide-react";
import { addMedia, removeMedia } from "@/app/admin/record-actions";
import { uploadImage } from "@/components/admin/ImageInput";
import { cn } from "@/lib/format";

export interface MediaItem {
  id?: string;
  url: string;
  name: string;
  source: "Uploads" | "Products" | "Site";
}

const TABS = ["Uploads", "Products", "Site"] as const;

/** every image the shop uses: your uploads, product photos and the site's own pictures */
export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Uploads");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState<string>();
  const [, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter((i) => i.source === tab && (!t || i.name.toLowerCase().includes(t))).slice(0, 300);
  }, [items, tab, q]);
  const count = (s: string) => items.filter((i) => i.source === s).length;

  const upload = async (files: FileList) => {
    setError(undefined);
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    setBusy(list.length);
    for (const f of list) {
      try {
        const url = await uploadImage(f, "media");
        const r = await addMedia(url, f.name);
        if (!r.ok) throw new Error(r.error);
      } catch (e) {
        setError(`${f.name}: ${(e as Error).message}`);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    setTab("Uploads");
    router.refresh();
  };

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url.startsWith("/") ? `${window.location.origin}${url}` : url);
    setCopied(url);
    setTimeout(() => setCopied(undefined), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-2xl bg-white p-1 ring-1 ring-line">
          {TABS.map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={cn("rounded-xl px-4 py-2 text-sm font-semibold", tab === t ? "bg-brand-900 text-white" : "text-ink hover:bg-surface")}>
              {t} <span className="opacity-60">{count(t)}</span>
            </button>
          ))}
        </div>
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search images</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name…" className="admin-input pl-10" />
        </label>
        <button type="button" disabled={busy > 0} onClick={() => input.current?.click()} className="btn-primary px-5 py-2.5">
          <Upload className="size-4" aria-hidden="true" /> {busy > 0 ? `Uploading ${busy}…` : "Upload images"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files?.length) void upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
      {shown.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
          {tab === "Uploads" ? "Upload banners, social posts, proof images or anything else you want a link for." : "Nothing matches."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {shown.map((m) => (
            <li key={m.id ?? m.url} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-line">
              <div className="relative aspect-square bg-surface">
                <Image src={m.url} alt={m.name} fill sizes="220px" className="object-cover" />
              </div>
              <div className="flex items-center gap-1 p-2">
                <span className="min-w-0 flex-1 truncate text-xs" title={m.name}>
                  {m.name}
                </span>
                <button type="button" onClick={() => copy(m.url)} aria-label="Copy link" title="Copy link" className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink">
                  {copied === m.url ? <Check className="size-4 text-[#11795C]" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                </button>
                {m.id && (
                  <button
                    type="button"
                    aria-label="Delete image"
                    title="Delete"
                    onClick={() => {
                      if (!confirm(`Delete ${m.name}? Anything using this link will lose the picture.`)) return;
                      start(async () => {
                        const r = await removeMedia(m.id!);
                        if (!r.ok) setError(r.error);
                        router.refresh();
                      });
                    }}
                    className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {shown.length === 300 && <p className="text-center text-xs text-muted">Showing the first 300 — search to narrow it down.</p>}
    </div>
  );
}
