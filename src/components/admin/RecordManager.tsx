"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Check, Copy, MessageCircle, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { removeRecord, saveRecord } from "@/app/admin/record-actions";
import { ImageInput } from "@/components/admin/ImageInput";
import { Pill, customerWhatsApp, fmtDate } from "@/components/admin/ui";
import { SECTIONS, type ColumnDef, type FieldDef, type SectionDef, type SectionKey } from "@/lib/admin/sections";
import { cn, formatINR } from "@/lib/format";

export interface RecordRow {
  id: string;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  /** values worked out by the page (e.g. how often a coupon was used) */
  meta?: Record<string, string | number | undefined>;
}

type Values = Record<string, string | number | boolean>;

/** a list of one kind of record with search, a filter and an add / edit form in a side panel */
export function RecordManager({ section, rows, products = [], addLabel }: { section: SectionKey; rows: RecordRow[]; products?: { slug: string; name: string }[]; addLabel?: string }) {
  const def = SECTIONS[section] as SectionDef;
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<{ id: string | null; values: Values }>();
  const [flash, setFlash] = useState<string>();

  const filterOptions = useMemo(() => {
    if (!def.filter) return [];
    const f = def.fields.find((x) => x.key === def.filter!.key);
    const present = new Set(rows.map((r) => String(r.data[def.filter!.key] ?? "")).filter(Boolean));
    return (f?.options ?? [...present].map((v) => ({ value: v, label: v }))).filter((o) => present.has(o.value));
  }, [def, rows]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filter === "all" || String(r.data[def.filter?.key ?? ""] ?? "") === filter) &&
        (!t || def.search.some((k) => String(r.data[k] ?? r.meta?.[k] ?? "").toLowerCase().includes(t)) || Object.values(r.meta ?? {}).some((v) => String(v ?? "").toLowerCase().includes(t))),
    );
  }, [rows, q, filter, def]);

  const open = (row?: RecordRow) => {
    const values: Values = {};
    for (const f of def.fields) {
      const v = row ? row.data[f.key] : f.default;
      if (v !== undefined && v !== null) values[f.key] = v as Values[string];
      else if (!row && f.type === "date" && f.required) values[f.key] = new Date().toISOString().slice(0, 10);
    }
    setEditing({ id: row?.id ?? null, values });
  };

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(undefined), 3000);
    return () => clearTimeout(t);
  }, [flash]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${def.noun}s…`} className="admin-input pl-10" />
        </label>
        {def.filter && filterOptions.length > 1 && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={def.filter.label} className="admin-input w-auto min-w-[160px]">
            <option value="all">All · {def.filter.label}</option>
            {filterOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        <button type="button" onClick={() => open()} className="btn-primary px-5 py-2.5">
          <Plus className="size-4" aria-hidden="true" /> {addLabel ?? `Add ${def.noun}`}
        </button>
      </div>

      {flash && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-[#E7F6F1] px-4 py-2.5 text-sm font-semibold text-[#11795C]">
          <Check className="size-4" aria-hidden="true" /> {flash}
        </p>
      )}

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <p className="mx-auto max-w-md text-[15px] text-muted">{def.empty}</p>
          <button type="button" onClick={() => open()} className="btn-primary mt-5 px-5 py-2.5">
            <Plus className="size-4" aria-hidden="true" /> {addLabel ?? `Add ${def.noun}`}
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-surface/60 text-xs uppercase tracking-wider text-muted">
                <tr>
                  {def.columns.map((c) => (
                    <th key={c.key} scope="col" className="px-4 py-3 font-bold">
                      {c.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((r) => (
                  <tr key={r.id} className="hover:bg-surface/40">
                    {def.columns.map((c) => (
                      <td key={c.key} className="max-w-[280px] px-4 py-3 align-middle">
                        <Cell col={c} row={r} />
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => open(r)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-50">
                        <Pencil className="size-3.5" aria-hidden="true" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">Nothing matches your search.</p>}
          <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
            {shown.length} of {rows.length} {def.noun}
            {rows.length === 1 ? "" : "s"}
          </p>
        </div>
      )}

      {editing && (
        <EditPanel
          def={def}
          section={section}
          editing={editing}
          products={products}
          onClose={() => setEditing(undefined)}
          onDone={(msg) => {
            setEditing(undefined);
            setFlash(msg);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Cell({ col, row }: { col: ColumnDef; row: RecordRow }) {
  const v = col.meta ? row.meta?.[col.key] : row.data[col.key];
  const empty = <span className="text-muted">—</span>;
  switch (col.type) {
    case "money":
      return v === undefined || v === "" ? empty : <span className="tabular-nums">{formatINR(Number(v))}</span>;
    case "number":
      return v === undefined || v === "" ? empty : <span className="tabular-nums">{String(v)}</span>;
    case "date":
      return v ? <span className="whitespace-nowrap">{fmtDate(String(v))}</span> : empty;
    case "toggle":
      return v ? <Pill tone="green">Yes</Pill> : <Pill>No</Pill>;
    case "badge":
      return v ? <Pill tone={col.tones?.[String(v)] ?? "blue"}>{labelOf(row, col.key, String(v))}</Pill> : empty;
    case "rating":
      return (
        <span className="flex text-amber-500" aria-label={`${v} stars`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className={cn("size-3.5", i < Number(v) ? "fill-current" : "opacity-25")} aria-hidden="true" />
          ))}
        </span>
      );
    case "image":
      return v ? (
        <span className="relative block size-11 overflow-hidden rounded-xl ring-1 ring-line">
          <Image src={String(v)} alt="" fill sizes="44px" className="object-cover" />
        </span>
      ) : (
        <span className="block size-11 rounded-xl bg-surface ring-1 ring-line" />
      );
    case "font":
      return v ? (
        <span className="text-lg" style={{ fontFamily: `"${String(v)}", cursive` }}>
          {String(row.data.sampleText ?? v)}
        </span>
      ) : (
        empty
      );
    case "orderLink":
      return v ? (
        <Link href={`/admin/orders/${encodeURIComponent(String(v))}`} className="font-semibold text-brand hover:underline">
          {String(v)}
        </Link>
      ) : (
        empty
      );
    case "proofLink":
      return v ? <ProofLink path={String(v)} phone={row.meta?.phone ? String(row.meta.phone) : undefined} /> : empty;
    default:
      return v === undefined || v === "" ? empty : <span className="line-clamp-2">{String(v)}</span>;
  }
}

/** the option's label for select values (e.g. "percent" → "% off") */
function labelOf(row: RecordRow, key: string, v: string) {
  for (const s of Object.values(SECTIONS) as SectionDef[]) {
    const f = s.fields.find((x) => x.key === key && x.options);
    const o = f?.options?.find((x) => x.value === v);
    if (o) return o.label;
  }
  return v;
}

function ProofLink({ path, phone }: { path: string; phone?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="flex items-center gap-1">
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(`${window.location.origin}${path}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50"
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />} {copied ? "Copied" : "Copy"}
      </button>
      {phone && (
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.open(customerWhatsApp(phone, `Hi! Here's the preview of your gift. Please take a look and approve it: ${window.location.origin}${path}`), "_blank");
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#11795C] hover:bg-[#E7F6F1]"
        >
          <MessageCircle className="size-3.5" aria-hidden="true" /> WhatsApp
        </a>
      )}
    </span>
  );
}

function EditPanel({
  def,
  section,
  editing,
  products,
  onClose,
  onDone,
}: {
  def: SectionDef;
  section: SectionKey;
  editing: { id: string | null; values: Values };
  products: { slug: string; name: string }[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [values, setValues] = useState<Values>(editing.values);
  const [error, setError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const set = (k: string, v: Values[string]) => setValues((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = () =>
    start(async () => {
      setError(undefined);
      const r = await saveRecord(section, editing.id, values);
      if (r.ok) onDone(editing.id ? "Saved." : `${def.noun[0].toUpperCase()}${def.noun.slice(1)} added.`);
      else setError(r.error);
    });

  const remove = () =>
    start(async () => {
      const r = await removeRecord(section, editing.id!);
      if (r.ok) onDone("Deleted.");
      else setError(r.error);
    });

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={editing.id ? `Edit ${def.noun}` : `Add ${def.noun}`}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-brand-900/30 backdrop-blur-[2px]" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="absolute inset-y-0 right-0 flex w-full max-w-xl animate-fade-in flex-col bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-heading text-xl font-bold capitalize text-brand-900">{editing.id ? `Edit ${def.noun}` : `New ${def.noun}`}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 hover:bg-surface">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="grid flex-1 content-start gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
          {def.fields.map((f) => (
            <Field key={f.key} f={f} value={values[f.key]} onChange={(v) => set(f.key, v)} products={products} folder={def.uploadFolder} />
          ))}
        </div>
        <div className="border-t border-line px-6 py-4">
          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={pending} className="btn-primary px-6 py-2.5">
              {pending ? "Saving…" : editing.id ? "Save changes" : `Add ${def.noun}`}
            </button>
            <button type="button" onClick={onClose} className="btn-ghost px-4 py-2.5">
              Cancel
            </button>
            {editing.id &&
              (confirmDelete ? (
                <span className="ml-auto flex items-center gap-2 text-sm">
                  Delete for good?
                  <button type="button" disabled={pending} onClick={remove} className="rounded-xl bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700">
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="btn-ghost px-3 py-2">
                    Keep
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                  <Trash2 className="size-4" aria-hidden="true" /> Delete
                </button>
              ))}
          </div>
        </div>
      </form>
    </div>
  );
}

export function Field({
  f,
  value,
  onChange,
  products = [],
  folder,
}: {
  f: FieldDef;
  value: Values[string] | undefined;
  onChange: (v: Values[string]) => void;
  products?: { slug: string; name: string }[];
  folder?: string;
}) {
  const id = `f-${f.key}`;
  const str = value === undefined ? "" : String(value);
  let control: React.ReactNode;
  switch (f.type) {
    case "textarea":
      control = <textarea id={id} value={str} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} rows={3} className="admin-input" />;
      break;
    case "select":
      control = (
        <select id={id} value={str} onChange={(e) => onChange(e.target.value)} className="admin-input">
          {!f.required && !f.default && <option value="">—</option>}
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case "product":
      control = (
        <select id={id} value={str} onChange={(e) => onChange(e.target.value)} className="admin-input">
          <option value="">Choose a product</option>
          {products.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
      );
      break;
    case "toggle":
      return (
        <label className={cn("flex cursor-pointer items-start gap-3 rounded-2xl bg-surface/60 p-3.5", f.full && "sm:col-span-2")}>
          <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 accent-brand" />
          <span>
            <span className="block text-sm font-bold">{f.label}</span>
            {f.hint && <span className="block text-xs text-muted">{f.hint}</span>}
          </span>
        </label>
      );
    case "rating":
      control = (
        <div className="flex gap-1" role="radiogroup" aria-label={f.label}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={Number(value) === n} aria-label={`${n} stars`} onClick={() => onChange(n)} className="rounded-lg p-1 text-amber-500 hover:bg-amber-50">
              <Star className={cn("size-6", n <= Number(value || 0) ? "fill-current" : "opacity-30")} aria-hidden="true" />
            </button>
          ))}
        </div>
      );
      break;
    case "image":
      control = <ImageInput id={id} value={str} onChange={onChange} folder={folder} />;
      break;
    default:
      control = (
        <input
          id={id}
          type={f.type === "money" || f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"}
          inputMode={f.type === "money" || f.type === "number" ? "decimal" : undefined}
          min={f.type === "money" || f.type === "number" ? 0 : undefined}
          step={f.type === "money" ? "1" : "any"}
          value={str}
          onChange={(e) => onChange(e.target.value)}
          placeholder={f.placeholder}
          className="admin-input"
        />
      );
  }
  return (
    <div className={cn(f.full && "sm:col-span-2")}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {f.label}
        {f.required && <span className="text-sale"> *</span>}
      </label>
      {control}
      {f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
    </div>
  );
}

