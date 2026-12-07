"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { formatDate, formatINR } from "@/lib/format";
import { useOrders } from "@/lib/orders";
import { useHydrated } from "@/lib/persisted-store";

export function OrderConfirmation() {
  const id = useSearchParams().get("order");
  const hydrated = useHydrated();
  const { orders } = useOrders();
  const order = orders.find((o) => o.id === id);

  if (!hydrated) return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  if (!order)
    return (
      <div className="text-center">
        <p className="font-semibold">We couldn&apos;t find that order on this device.</p>
        <Link href="/track-order" className="btn-primary mt-4">
          Track an order
        </Link>
      </div>
    );

  return (
    <div>
      <div className="rounded-3xl bg-brand-50 p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto size-14 text-success" aria-hidden="true" />
        <h1 className="mt-3 text-2xl sm:text-[32px] lg:text-4xl">Thank you — your order is in!</h1>
        <p className="mt-2 text-muted">
          Order <strong className="text-ink">{order.id}</strong> · confirmation sent to {order.email}
        </p>
        <p className="mt-1 text-sm">
          Estimated delivery by <strong>{formatDate(order.estimatedDelivery, { weekday: "long", day: "numeric", month: "long" })}</strong>
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="card p-4 text-sm">
          <h2 className="mb-2 font-bold">Delivering to</h2>
          <p>
            {order.address.name}
            <br />
            {order.address.line1}
            {order.address.line2 && `, ${order.address.line2}`}
            <br />
            {order.address.city}, {order.address.state} {order.address.pincode}
            <br />
            {order.address.phone}
          </p>
        </div>
        <div className="card p-4 text-sm">
          <h2 className="mb-2 font-bold">Payment</h2>
          <p>{order.payment.method === "online" ? "Paid online (test mode)" : "Cash on delivery"}</p>
          {order.payment.reference && <p className="text-xs text-muted">Ref: {order.payment.reference}</p>}
          <p className="mt-2 text-lg font-bold">{formatINR(order.totals.total)}</p>
        </div>
      </div>

      <ul className="card mt-4 divide-y divide-line">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 p-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.thumbnail ?? i.image} alt="" className="size-14 rounded-lg object-cover" />
            <span className="flex-1">
              <span className="block font-medium">{i.productName}</span>
              <span className="text-xs text-muted">
                {i.sizeLabel} × {i.quantity}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={`/track-order?order=${order.id}`} className="btn-primary">
          Track this order
        </Link>
        <Link href="/" className="btn-outline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
