"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format";

/** revenue by day: one series, thin bars with rounded tops, a hover tooltip and a table view */
export function DailyBars({ days }: { days: { date: string; revenue: number; orders: number }[] }) {
  const [hover, setHover] = useState<number>();
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const nice = niceMax(max);
  const h = 200;
  const label = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const step = Math.ceil(days.length / 8);
  return (
    <div>
      <div className="relative flex gap-2">
        {/* y axis */}
        <div className="flex w-14 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums text-muted" style={{ height: h }}>
          {[nice, nice / 2, 0].map((v) => (
            <span key={v} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {formatINR(v)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ top: h / 2 }} />
          <div className="flex items-end gap-[2px] border-b border-line" style={{ height: h }} onMouseLeave={() => setHover(undefined)}>
            {days.map((d, i) => (
              <button
                key={d.date}
                type="button"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(undefined)}
                aria-label={`${label(d.date)}: ${formatINR(d.revenue)} from ${d.orders} orders`}
                className="group flex h-full flex-1 items-end focus:outline-none"
              >
                <span
                  className={`block w-full rounded-t-[4px] transition-colors ${hover === i ? "bg-brand-900" : "bg-brand"}`}
                  style={{ height: d.revenue ? Math.max(3, (d.revenue / nice) * h) : 0 }}
                />
              </button>
            ))}
          </div>
          {hover !== undefined && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl bg-brand-900 px-3 py-2 text-xs text-white shadow-lg"
              style={{ left: `${((hover + 0.5) / days.length) * 100}%`, top: -8 }}
            >
              <p className="font-bold">{label(days[hover].date)}</p>
              <p className="tabular-nums">
                {formatINR(days[hover].revenue)} · {days[hover].orders} order{days[hover].orders === 1 ? "" : "s"}
              </p>
            </div>
          )}
          <div className="mt-1.5 flex text-[11px] text-muted">
            {days.map((d, i) => (
              <span key={d.date} className="flex-1 text-center">
                {i % step === 0 ? label(d.date) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-brand">Show as a table</summary>
        <table className="mt-2 w-full max-w-md text-left">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 font-semibold">Day</th>
              <th className="py-1 text-right font-semibold">Orders</th>
              <th className="py-1 text-right font-semibold">Sales</th>
            </tr>
          </thead>
          <tbody>
            {days
              .filter((d) => d.orders)
              .map((d) => (
                <tr key={d.date} className="border-t border-line">
                  <td className="py-1">{label(d.date)}</td>
                  <td className="py-1 text-right tabular-nums">{d.orders}</td>
                  <td className="py-1 text-right tabular-nums">{formatINR(d.revenue)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) ?? v;
}
