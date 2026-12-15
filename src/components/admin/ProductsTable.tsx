"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Box, Eye, EyeOff, Pencil, RotateCcw, Search, Trash2, X } from "lucide-react";
import { deleteProduct, restoreBuiltIn, setStatus, setThreeD as switchThreeD } from "@/app/admin/actions";
import { StatusPill, Thumb } from "@/components/admin/bits";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { cn, formatINR } from "@/lib/format";

export interface ProductRowData {
  slug: string;
  name: string;
  category: string;
  categoryName: string;
  type: string;
  image?: string;
  price: number;
  status: "published" | "draft" | "hidden";
  source: "built-in" | "edited" | "new";
  threeD: boolean;
  threeDLabel: string;
  /** name-only products (no photos) show a live name preview instead of 3D */
  nameOnly?: boolean;
  updatedAt?: string;
}

const STATUS = [
  { id: "all", label: "All" },
  { id: "published", label: "Live" },
  { id: "draft", label: "Drafts" },
  { id: "hidden", label: "Hidden" },
] as const;

/** the product list: search, filters and quick actions (show / hide, delete, restore) */
export function ProductsTable({ rows, categories, canSave }: { rows: ProductRowData[]; categories: { slug: string; name: string }[]; canSave: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState(params.get("category") ?? "all");
  const [status, setStatusFilter] = useState<(typeof STATUS)[number]["id"]>("all");
  const [threeD, setThreeD] = useState<"all" | "on" | "off">("all");
  const [busy, setBusy] = useState<string>();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [confirm, setConfirm] = useState<ProductRowData>();
  const [, start] = useTransition();

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (category === "all" || r.category === category) &&
        (status === "all" || r.status === status) &&
        (threeD === "all" || (threeD === "on") === r.threeD) &&
        (!t || `${r.name} ${r.type} ${r.categoryName}`.toLowerCase().includes(t)),
    );
  }, [rows, q, category, status, threeD]);

  const counts = useMemo(() => Object.fromEntries(STATUS.map((s) => [s.id, s.id === "all" ? rows.length : rows.filter((r) => r.status === s.id).length])), [rows]);

  const run = (slug: string, action: () => Promise<{ ok: boolean; error?: string }>, done: string) => {
    setBusy(slug);
    setMessage(undefined);
    start(async () => {
      const r = await action();
      setBusy(undefined);
      setMessage(r.ok ? { ok: true, text: done } : { ok: false, text: r.error ?? "Something went wrong." });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {/* filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-line">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or type" className="h-11 w-full rounded-2xl bg-surface pl-10 pr-9 text-[15px] outline-none ring-brand/30 focus:ring-2" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-white">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </label>
        <div className="w-full sm:w-56">
          <SelectMenu
            label="Category"
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: "All categories" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>
        <div className="flex rounded-2xl bg-surface p-1" role="group" aria-label="3D view">
          {(["all", "on", "off"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setThreeD(v)}
              aria-pressed={threeD === v}
              className={cn("flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold", threeD === v ? "bg-white text-brand-900 shadow-soft" : "text-muted hover:text-ink")}
            >
              {v !== "all" && <Box className="size-4" aria-hidden="true" />}
              {v === "all" ? "Any view" : v === "on" ? "3D on" : "3D off"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Status">
        {STATUS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={status === s.id}
            onClick={() => setStatusFilter(s.id)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition-colors", status === s.id ? "bg-brand-900 text-white ring-brand-900" : "bg-white text-ink ring-line hover:ring-brand/40")}
          >
            {s.label} <span className={cn("ml-1 tabular-nums", status === s.id ? "text-white/70" : "text-muted")}>{counts[s.id]}</span>
          </button>
        ))}
      </div>

      {message && (
        <p role="status" className={cn("rounded-2xl px-4 py-3 text-sm font-semibold", message.ok ? "bg-[#E7F6F1] text-[#11795C]" : "bg-red-50 text-red-700")}>
          {message.text}
        </p>
      )}

      {/* list */}
      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        {shown.length === 0 ? (
          <p className="p-10 text-center text-muted">No products match. Try another search or filter.</p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r.slug} className={cn("flex flex-wrap items-center gap-4 px-4 py-3 sm:flex-nowrap sm:px-5", busy === r.slug && "opacity-50")}>
                <Link href={`/admin/products/${r.slug}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <Thumb src={r.image} className="size-14" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink hover:text-brand">{r.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {r.categoryName} · {r.type}
                      {r.source !== "built-in" && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand">{r.source === "new" ? "Added here" : "Edited"}</span>}
                    </span>
                  </span>
                </Link>
                {r.nameOnly || !canSave ? (
                  <span
                    title={r.nameOnly ? "Name-only product: customers see a live name preview" : r.threeD ? `3D: ${r.threeDLabel}` : "No 3D view"}
                    className={cn("hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold md:inline-flex", r.threeD ? "bg-brand-50 text-brand" : "bg-surface text-muted")}
                  >
                    <Box className="size-3.5" aria-hidden="true" />
                    {r.nameOnly ? "Name preview" : r.threeD ? r.threeDLabel : "No 3D"}
                  </span>
                ) : (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.threeD}
                    aria-label={`3D view for ${r.name}`}
                    title={r.threeD ? `3D: ${r.threeDLabel} — click to turn off` : "Click to show this product in 3D"}
                    onClick={() => run(r.slug, () => switchThreeD(r.slug, !r.threeD), r.threeD ? `3D is off for ${r.name}.` : `${r.name} now shows in 3D.`)}
                    className={cn("hidden items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-bold ring-1 transition-colors md:inline-flex", r.threeD ? "bg-brand-50 text-brand ring-brand/30" : "bg-white text-muted ring-line hover:bg-surface")}
                  >
                    <span className={cn("relative h-4 w-7 rounded-full transition-colors", r.threeD ? "bg-brand" : "bg-line")}>
                      <span className={cn("absolute top-0.5 size-3 rounded-full bg-white shadow transition-all", r.threeD ? "left-3.5" : "left-0.5")} />
                    </span>
                    <Box className="size-3.5" aria-hidden="true" />
                    <span className="max-w-[130px] truncate">{r.threeD ? r.threeDLabel : "3D off"}</span>
                  </button>
                )}
                <span className="w-20 text-right text-sm font-semibold tabular-nums">{formatINR(r.price)}</span>
                <StatusPill status={r.status} />
                <span className="flex gap-1">
                  <IconButton label="Edit" href={`/admin/products/${r.slug}`} Icon={Pencil} />
                  {canSave &&
                    (r.status === "published" ? (
                      <IconButton label="Hide from shop" Icon={EyeOff} onClick={() => run(r.slug, () => setStatus(r.slug, "hidden"), `${r.name} is hidden from the shop.`)} />
                    ) : (
                      <IconButton label="Show in shop" Icon={Eye} onClick={() => run(r.slug, () => setStatus(r.slug, "published"), `${r.name} is live.`)} />
                    ))}
                  {canSave && r.source === "edited" && (
                    <IconButton label="Undo dashboard changes" Icon={RotateCcw} onClick={() => run(r.slug, () => restoreBuiltIn(r.slug), `${r.name} is back to how it was.`)} />
                  )}
                  {canSave && r.source === "new" && <IconButton label="Delete" Icon={Trash2} danger onClick={() => setConfirm(r)} />}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="del-title">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Cancel" onClick={() => setConfirm(undefined)} />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <h2 id="del-title" className="font-heading text-xl font-bold text-brand-900">
              {confirm.source === "new" ? "Delete this product?" : "Remove this product from the shop?"}
            </h2>
            <p className="mt-2 text-[15px] text-muted">
              {confirm.source === "new"
                ? `${confirm.name} and its photos will be deleted for good, from the shop and from Cloudinary.`
                : `${confirm.name} will be hidden from the shop. You can bring it back any time.`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-outline px-5 py-2.5" onClick={() => setConfirm(undefined)}>
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 font-semibold text-white hover:bg-red-700"
                onClick={() => {
                  const r = confirm;
                  setConfirm(undefined);
                  run(r.slug, () => deleteProduct(r.slug), r.source === "new" ? `${r.name} was deleted.` : `${r.name} is hidden from the shop.`);
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" /> {confirm.source === "new" ? "Delete" : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function IconButton({ label, Icon, onClick, href, danger }: { label: string; Icon: typeof Pencil; onClick?: () => void; href?: string; danger?: boolean }) {
  const cls = cn("flex size-9 items-center justify-center rounded-xl text-muted transition-colors", danger ? "hover:bg-red-50 hover:text-red-600" : "hover:bg-surface hover:text-brand-900");
  return href ? (
    <Link href={href} className={cls} aria-label={label} title={label}>
      <Icon className="size-[18px]" aria-hidden="true" />
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls} aria-label={label} title={label}>
      <Icon className="size-[18px]" aria-hidden="true" />
    </button>
  );
}
