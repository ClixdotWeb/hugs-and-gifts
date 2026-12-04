"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { orderProgress, useOrders } from "@/lib/orders";
import { useHydrated } from "@/lib/persisted-store";
import { OrderTimeline } from "./OrderTimeline";

/**
 * Demo tracking against orders stored on this device.
 * Replace the lookup with a call to your orders API + courier tracking.
 */
export function TrackOrderView() {
  const sp = useSearchParams();
  const hydrated = useHydrated();
  const { orders } = useOrders();
  const [orderId, setOrderId] = useState(sp.get("order") ?? "");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(!!sp.get("order"));
  const prefilled = sp.get("order");

  const match = orders.find(
    (o) => o.id.toUpperCase() === orderId.trim().toUpperCase() && (prefilled === o.id || o.phone === phone || o.address.phone === phone),
  );

  return (
    <div className="mt-6 space-y-6">
      <form
        className="card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
      >
        <label>
          <span className="label">Order number</span>
          <input className="input uppercase" placeholder="e.g. KS123456" value={orderId} onChange={(e) => setOrderId(e.target.value)} required />
        </label>
        <label>
          <span className="label">Mobile number</span>
          <input
            className="input"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            required={!prefilled}
          />
        </label>
        <button type="submit" className="btn-primary">
          Track
        </button>
      </form>

      <div aria-live="polite">
        {hydrated && submitted && !match && (
          <p className="rounded-xl bg-surface p-4 text-sm">
            We couldn&apos;t find an order with those details. Check the order number in your confirmation email, or contact us on WhatsApp.
          </p>
        )}
        {hydrated && match && (
          <div className="card space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="text-sm text-muted">Order</p>
                <p className="font-bold">{match.id}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted">Placed</p>
                <p className="font-semibold">{formatDate(match.createdAt)}</p>
              </div>
            </div>
            <OrderTimeline order={match} />
            {!match.cancelled && orderProgress(match).status === "Delivered" && <p className="text-sm font-semibold text-success">Delivered to {match.address.city}, {match.address.pincode}</p>}
            {!match.cancelled && orderProgress(match).status !== "Delivered" && (
              <p className="text-sm">
                Expected by <strong>{formatDate(match.estimatedDelivery, { weekday: "long", day: "numeric", month: "long" })}</strong> to {match.address.city},{" "}
                {match.address.pincode}
              </p>
            )}
            <ul className="text-sm text-muted">
              {match.items.map((i) => (
                <li key={i.id}>
                  {i.productName} — {i.sizeLabel} × {i.quantity}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
