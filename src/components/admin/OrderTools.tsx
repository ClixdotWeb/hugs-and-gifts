"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, ImageOff, PackageCheck, RotateCcw, Search, Truck } from "lucide-react";
import { addNote, markDelivered, markPaid, saveShipment, setItemCheck, setStage, type OrderResult } from "@/app/admin/order-actions";
import { Pill, StagePill, fmtDate } from "@/components/admin/ui";
import { STAGES, type ItemCheck, type Stage } from "@/lib/shop-types";
import { cn, formatINR } from "@/lib/format";

/** runs a dashboard action, then reloads the page's data; returns [run, pending, error] */
function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const go = (fn: () => Promise<OrderResult>, after?: () => void) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (r.ok) {
        after?.();
        router.refresh();
      } else setError(r.error);
    });
  return [go, pending, error] as const;
}

const ErrorLine = ({ error }: { error?: string }) =>
  error ? (
    <p role="alert" className="mt-2 text-sm text-red-700">
      {error}
    </p>
  ) : null;

/* ───────────── orders list ───────────── */

export interface OrderRow {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  city: string;
  items: number;
  itemNames: string;
  total: number;
  payment: string;
  paid: boolean;
  stage: Stage;
  thumb?: string;
}

export function OrdersTable({ rows, initialStage = "all" }: { rows: OrderRow[]; initialStage?: string }) {
  const [stage, setStageFilter] = useState(initialStage);
  const [pay, setPay] = useState("all");
  const [q, setQ] = useState("");
  const counts = useMemo(() => Object.fromEntries(STAGES.map((s) => [s, rows.filter((r) => r.stage === s).length])), [rows]);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (stage === "all" || r.stage === stage) &&
        (pay === "all" || (pay === "unpaid" ? !r.paid : r.payment === pay)) &&
        (!t || `${r.id} ${r.name} ${r.phone} ${r.city} ${r.itemNames}`.toLowerCase().includes(t)),
    );
  }, [rows, stage, pay, q]);

  return (
    <div className="space-y-4">
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {["all", ...STAGES].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStageFilter(s)}
            className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1", stage === s ? "bg-brand-900 text-white ring-brand-900" : "bg-white text-ink ring-line hover:bg-surface")}
          >
            {s === "all" ? "All" : s} <span className="opacity-60">{s === "all" ? rows.length : counts[s]}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search orders</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order number, name, phone, city or product…" className="admin-input pl-10" />
        </label>
        <select value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Payment" className="admin-input w-auto">
          <option value="all">All payments</option>
          <option value="online">Paid online</option>
          <option value="cod">Cash on delivery</option>
          <option value="unpaid">Not paid yet</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-bold">Order</th>
                <th className="px-4 py-3 font-bold">Customer</th>
                <th className="px-4 py-3 font-bold">Items</th>
                <th className="px-4 py-3 font-bold">Total</th>
                <th className="px-4 py-3 font-bold">Payment</th>
                <th className="px-4 py-3 font-bold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.id} className="relative hover:bg-surface/40">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${r.id}`} className="font-bold text-brand after:absolute after:inset-0">
                      {r.id}
                    </Link>
                    <span className="block text-xs text-muted">{fmtDate(r.createdAt, true)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold">{r.name}</span>
                    <span className="block text-xs text-muted">
                      {r.city} · {r.phone}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2.5">
                      <Thumb src={r.thumb} />
                      <span className="line-clamp-2 max-w-[220px]">{r.itemNames}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{formatINR(r.total)}</td>
                  <td className="px-4 py-3">
                    <Pill tone={r.paid ? "green" : "amber"}>{r.payment === "cod" ? (r.paid ? "COD · paid" : "COD") : r.paid ? "Paid" : "Unpaid"}</Pill>
                  </td>
                  <td className="px-4 py-3">
                    <StagePill stage={r.stage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted">No orders here.</p>}
      </div>
    </div>
  );
}

/** a photo of an order item: uploaded copy, or the small preview saved with the order */
export function Thumb({ src, size = 44, className }: { src?: string; size?: number; className?: string }) {
  if (!src)
    return (
      <span className={cn("flex shrink-0 items-center justify-center rounded-xl bg-surface text-muted ring-1 ring-line", className)} style={{ width: size, height: size }}>
        <ImageOff className="size-4" aria-hidden="true" />
      </span>
    );
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-xl bg-surface ring-1 ring-line", className)} style={{ width: size, height: size }}>
      <Image src={src} alt="" fill sizes={`${size}px`} unoptimized={src.startsWith("data:")} className="object-cover" />
    </span>
  );
}

/* ───────────── one order ───────────── */

export function StageControl({ id, stage }: { id: string; stage: Stage }) {
  const [go, pending, error] = useAction();
  return (
    <div>
      <label htmlFor="stage" className="mb-1.5 block text-sm font-bold">
        Stage
      </label>
      <select id="stage" value={stage} disabled={pending} onChange={(e) => go(() => setStage(id, e.target.value as Stage))} className="admin-input">
        {STAGES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <ErrorLine error={error} />
    </div>
  );
}

/** ← / → buttons that move an order one stage along the production board */
export function StageStepper({ id, stage, order }: { id: string; stage: Stage; order: Stage[] }) {
  const [go, pending, error] = useAction();
  const i = order.indexOf(stage);
  return (
    <div>
      <div className="flex gap-1.5">
        <button type="button" disabled={pending || i <= 0} onClick={() => go(() => setStage(id, order[i - 1]))} aria-label={`Back to ${order[i - 1] ?? ""}`} className="rounded-lg p-1.5 text-muted ring-1 ring-line hover:bg-surface disabled:opacity-30">
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={pending || i < 0}
          onClick={() => go(() => setStage(id, i === order.length - 1 ? "Shipped" : order[i + 1]))}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-brand disabled:opacity-50"
        >
          {i === order.length - 1 ? "To dispatch" : order[i + 1]} <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <ErrorLine error={error} />
    </div>
  );
}

export function ItemCheckButtons({ id, itemId, check, whatsapp }: { id: string; itemId: string; check: ItemCheck; whatsapp?: string }) {
  const [go, pending, error] = useAction();
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {check === "approved" ? (
          <>
            <Pill tone="green">
              <Check className="mr-1 size-3.5" aria-hidden="true" /> Ready to print
            </Pill>
            <button type="button" disabled={pending} onClick={() => go(() => setItemCheck(id, itemId, "pending"))} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">
              <RotateCcw className="size-3" aria-hidden="true" /> Undo
            </button>
          </>
        ) : (
          <>
            <button type="button" disabled={pending} onClick={() => go(() => setItemCheck(id, itemId, "approved"))} className="inline-flex items-center gap-1.5 rounded-xl bg-[#11795C] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#0d634b] disabled:opacity-60">
              <Check className="size-4" aria-hidden="true" /> Looks good
            </button>
            {check === "reupload" ? (
              <Pill tone="amber">Waiting for new photos</Pill>
            ) : (
              <button type="button" disabled={pending} onClick={() => go(() => setItemCheck(id, itemId, "reupload"))} className="rounded-xl px-3.5 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-50">
                Ask for better photos
              </button>
            )}
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noreferrer" className="rounded-xl px-3 py-2 text-sm font-semibold text-[#11795C] hover:bg-[#E7F6F1]">
                Message on WhatsApp
              </a>
            )}
          </>
        )}
      </div>
      <ErrorLine error={error} />
    </div>
  );
}

export function ShipmentForm({ id, courier = "", awb = "", trackingUrl = "", compact, shipped }: { id: string; courier?: string; awb?: string; trackingUrl?: string; compact?: boolean; shipped?: boolean }) {
  const [go, pending, error] = useAction();
  const [v, setV] = useState({ courier, awb, trackingUrl });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go(() => saveShipment(id, v));
      }}
    >
      <div className={cn("grid gap-2", compact ? "sm:grid-cols-[1fr_1fr_auto]" : "sm:grid-cols-2")}>
        <input value={v.courier} onChange={(e) => setV({ ...v, courier: e.target.value })} placeholder="Courier (e.g. Delhivery)" aria-label="Courier" className="admin-input" />
        <input value={v.awb} onChange={(e) => setV({ ...v, awb: e.target.value })} placeholder="Tracking / AWB number" aria-label="Tracking number" className="admin-input" />
        {!compact && (
          <input value={v.trackingUrl} onChange={(e) => setV({ ...v, trackingUrl: e.target.value })} placeholder="Tracking link (optional — made from settings)" aria-label="Tracking link" className="admin-input sm:col-span-2" />
        )}
        <button type="submit" disabled={pending} className={cn("btn-primary px-5 py-2.5", !compact && "sm:col-span-2 sm:justify-self-start")}>
          <Truck className="size-4" aria-hidden="true" /> {pending ? "Saving…" : shipped ? "Update shipment" : "Mark shipped"}
        </button>
      </div>
      <ErrorLine error={error} />
    </form>
  );
}

export function DeliveredButton({ id }: { id: string }) {
  const [go, pending, error] = useAction();
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => go(() => markDelivered(id))} className="btn-outline px-4 py-2 text-sm">
        <PackageCheck className="size-4" aria-hidden="true" /> {pending ? "Saving…" : "Mark delivered"}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

export function MarkPaidButton({ id }: { id: string }) {
  const [go, pending, error] = useAction();
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => go(() => markPaid(id))} className="btn-outline px-4 py-2 text-sm">
        {pending ? "Saving…" : "Mark as paid"}
      </button>
      <ErrorLine error={error} />
    </div>
  );
}

export function NoteForm({ id }: { id: string }) {
  const [go, pending, error] = useAction();
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go(() => addNote(id, text), () => setText(""));
      }}
    >
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a note for the team (only you can see it)" rows={2} aria-label="Note" className="admin-input" />
      <button type="submit" disabled={pending || !text.trim()} className="btn-outline mt-2 px-4 py-2 text-sm">
        {pending ? "Saving…" : "Add note"}
      </button>
      <ErrorLine error={error} />
    </form>
  );
}

