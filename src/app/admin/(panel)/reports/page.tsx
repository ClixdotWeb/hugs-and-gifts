import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { IndianRupee, Percent, ReceiptText, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { DailyBars } from "@/components/admin/Charts";
import { Loading, Panel, StatTile } from "@/components/admin/ui";
import { getCategory } from "@/data/categories";
import { getProduct } from "@/data/products";
import { listOrders } from "@/lib/admin/orders";
import { cn, formatINR } from "@/lib/format";

export const metadata = { title: "Reports" };

const RANGES = [7, 30, 90] as const;

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <>
      <PageHeader title="Reports" subtitle="Sales, best sellers and how customers pay. Cancelled orders are left out." />
      <Suspense fallback={<Loading />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await connection();
  const sp = await searchParams;
  const range = RANGES.find((r) => String(r) === sp.days) ?? 30;
  const all = await listOrders();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (range - 1));
  const prevStart = new Date(start.getTime() - range * 864e5);
  const inRange = all.filter((o) => o.stage !== "Cancelled" && new Date(o.createdAt) >= start);
  const prev = all.filter((o) => o.stage !== "Cancelled" && new Date(o.createdAt) >= prevStart && new Date(o.createdAt) < start);
  const sum = (os: typeof all) => os.reduce((n, o) => n + o.totals.total, 0);
  const revenue = sum(inRange);
  const prevRevenue = sum(prev);
  const change = prevRevenue ? Math.round(((revenue - prevRevenue) / prevRevenue) * 100) : undefined;
  const aov = inRange.length ? Math.round(revenue / inRange.length) : 0;
  const cancelled = all.filter((o) => o.stage === "Cancelled" && new Date(o.createdAt) >= start).length;

  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const days = Array.from({ length: range }, (_, i) => {
    const d = new Date(start.getTime() + i * 864e5);
    return { date: key(d), revenue: 0, orders: 0 };
  });
  const byDay = new Map(days.map((d) => [d.date, d]));
  for (const o of inRange) {
    const d = byDay.get(key(new Date(o.createdAt)));
    if (d) {
      d.revenue += o.totals.total;
      d.orders++;
    }
  }

  const products = new Map<string, { name: string; qty: number; revenue: number }>();
  const categories = new Map<string, number>();
  for (const o of inRange)
    for (const i of o.items) {
      const p = products.get(i.productSlug) ?? { name: i.productName, qty: 0, revenue: 0 };
      p.qty += i.quantity;
      p.revenue += i.unitPrice * i.quantity;
      products.set(i.productSlug, p);
      const cat = getProduct(i.productSlug)?.category;
      const name = (cat && getCategory(cat)?.name) ?? "Other";
      categories.set(name, (categories.get(name) ?? 0) + i.unitPrice * i.quantity);
    }
  const top = [...products.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  const cats = [...categories.entries()].sort((a, b) => b[1] - a[1]);
  const catMax = Math.max(1, ...cats.map((c) => c[1]));
  const cod = inRange.filter((o) => o.payment.method === "cod").length;
  const coupons = new Map<string, number>();
  for (const o of inRange) if (o.totals.couponCode) coupons.set(o.totals.couponCode, (coupons.get(o.totals.couponCode) ?? 0) + 1);
  const express = inRange.filter((o) => o.delivery === "express").length;
  const pct = (n: number) => (inRange.length ? `${Math.round((n / inRange.length) * 100)}%` : "—");

  return (
    <div className="space-y-6">
      <div className="flex gap-1.5">
        {RANGES.map((r) => (
          <Link key={r} href={`/admin/reports?days=${r}`} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold ring-1", r === range ? "bg-brand-900 text-white ring-brand-900" : "bg-white ring-line hover:bg-surface")}>
            Last {r} days
          </Link>
        ))}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile Icon={IndianRupee} label="Sales" value={formatINR(revenue)} note={change === undefined ? "No sales in the period before" : `${change >= 0 ? "+" : ""}${change}% on the ${range} days before`} tone="green" />
        <StatTile Icon={ShoppingBag} label="Orders" value={inRange.length} note={`${cancelled} cancelled`} tone="blue" />
        <StatTile Icon={ReceiptText} label="Average order" value={formatINR(aov)} tone="purple" />
        <StatTile Icon={Percent} label="Cash on delivery" value={pct(cod)} note={`${cod} of ${inRange.length} orders`} tone="amber" />
      </ul>
      <Panel title="Sales by day" subtitle={`Last ${range} days`}>
        <DailyBars days={days} />
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Best sellers" subtitle="By sales">
          {top.length === 0 ? (
            <p className="text-sm text-muted">No sales in this period.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="pb-2 font-semibold">Product</th>
                  <th className="pb-2 text-right font-semibold">Sold</th>
                  <th className="pb-2 text-right font-semibold">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {top.map((p) => (
                  <tr key={p.name}>
                    <td className="py-2">{p.name}</td>
                    <td className="py-2 text-right tabular-nums">{p.qty}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{formatINR(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title="Sales by category">
          {cats.length === 0 ? (
            <p className="text-sm text-muted">No sales in this period.</p>
          ) : (
            <ul className="space-y-3">
              {cats.map(([name, v]) => (
                <li key={name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold">{name}</span>
                    <span className="tabular-nums text-muted">{formatINR(v)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(v / catMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel title="How customers order">
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          <div className="rounded-2xl bg-surface/60 p-4">
            <dt className="text-muted">Express delivery</dt>
            <dd className="font-heading text-2xl font-bold text-brand-900">{pct(express)}</dd>
          </div>
          <div className="rounded-2xl bg-surface/60 p-4">
            <dt className="text-muted">Used a coupon</dt>
            <dd className="font-heading text-2xl font-bold text-brand-900">{pct([...coupons.values()].reduce((a, b) => a + b, 0))}</dd>
          </div>
          <div className="rounded-2xl bg-surface/60 p-4">
            <dt className="text-muted">Top coupons</dt>
            <dd className="mt-1">{coupons.size ? [...coupons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${c} (${n})`).join(", ") : "None used"}</dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}
