"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ChevronDown, Download, MessageCircle, Search } from "lucide-react";
import { Pill, StagePill, customerWhatsApp, fmtDate } from "@/components/admin/ui";
import type { Stage } from "@/lib/shop-types";
import { cn, formatINR } from "@/lib/format";

export interface CustomerRow {
  key: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  orders: { id: string; createdAt: string; total: number; stage: Stage }[];
  spent: number;
  lastOrder: string;
  subscribed: boolean;
}

const SORTS = { recent: "Most recent", spent: "Most spent", orders: "Most orders" } as const;

export function CustomersTable({ rows }: { rows: CustomerRow[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("recent");
  const [open, setOpen] = useState<string>();
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows
      .filter((r) => !t || `${r.name} ${r.phone} ${r.email} ${r.city}`.toLowerCase().includes(t))
      .sort((a, b) => (sort === "spent" ? b.spent - a.spent : sort === "orders" ? b.orders.length - a.orders.length : b.lastOrder.localeCompare(a.lastOrder)));
  }, [rows, q, sort]);

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [["Name", "Phone", "Email", "City", "Orders", "Spent", "Last order", "Newsletter"], ...shown.map((r) => [r.name, r.phone, r.email, r.city, r.orders.length, r.spent, r.lastOrder.slice(0, 10), r.subscribed ? "yes" : "no"])];
    const blob = new Blob([lines.map((l) => l.map(esc).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "customers.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, email or city…" className="admin-input pl-10" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} aria-label="Sort" className="admin-input w-auto">
          {Object.entries(SORTS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button type="button" onClick={exportCsv} className="btn-outline px-4 py-2.5">
          <Download className="size-4" aria-hidden="true" /> Export CSV
        </button>
      </div>
      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line bg-surface/60 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-bold">Customer</th>
                <th className="px-4 py-3 font-bold">City</th>
                <th className="px-4 py-3 font-bold">Orders</th>
                <th className="px-4 py-3 font-bold">Spent</th>
                <th className="px-4 py-3 font-bold">Last order</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <Fragment key={r.key}>
                  <tr className="hover:bg-surface/40">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2 font-semibold">
                        {r.name}
                        {r.orders.length > 1 && <Pill tone="purple">Returning</Pill>}
                        {r.subscribed && <Pill tone="teal">Newsletter</Pill>}
                      </span>
                      <span className="block text-xs text-muted">
                        {r.phone} · {r.email}
                      </span>
                    </td>
                    <td className="px-4 py-3">{r.city}</td>
                    <td className="px-4 py-3 tabular-nums">{r.orders.length}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{formatINR(r.spent)}</td>
                    <td className="px-4 py-3">{fmtDate(r.lastOrder)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1">
                        <a href={customerWhatsApp(r.phone, `Hi ${r.name.split(" ")[0]}!`)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${r.name}`} className="rounded-lg p-2 text-[#11795C] hover:bg-[#E7F6F1]">
                          <MessageCircle className="size-4" aria-hidden="true" />
                        </a>
                        <button type="button" onClick={() => setOpen(open === r.key ? undefined : r.key)} aria-expanded={open === r.key} aria-label="Show orders" className="rounded-lg p-2 text-muted hover:bg-surface">
                          <ChevronDown className={cn("size-4 transition", open === r.key && "rotate-180")} aria-hidden="true" />
                        </button>
                      </span>
                    </td>
                  </tr>
                  {open === r.key && (
                    <tr className="bg-surface/30">
                      <td colSpan={6} className="px-4 py-3">
                        <ul className="flex flex-wrap gap-2">
                          {r.orders.map((o) => (
                            <li key={o.id}>
                              <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-line hover:ring-brand">
                                <b className="text-brand">{o.id}</b> {fmtDate(o.createdAt)} · {formatINR(o.total)} <StagePill stage={o.stage} />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">No customers match.</p>}
      </div>
    </div>
  );
}
