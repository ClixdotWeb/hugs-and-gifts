"use client";

import { MapPin, Truck } from "lucide-react";
import { useState } from "react";
import { estimateDelivery } from "@/lib/delivery";
import { formatDate } from "@/lib/format";

export function DeliveryEstimator({ dispatchDays }: { dispatchDays: number }) {
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<ReturnType<typeof estimateDelivery> | null>(null);

  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-2 flex items-center gap-2 text-sm font-bold">
        <Truck className="size-4" aria-hidden="true" /> Check delivery date
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(estimateDelivery(pin, dispatchDays));
        }}
      >
        <label className="relative flex-1">
          <span className="sr-only">PIN code</span>
          <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter PIN code"
            className="input pl-9"
          />
        </label>
        <button type="submit" className="btn-outline px-4">
          Check
        </button>
      </form>
      <div aria-live="polite" className="mt-2 text-sm">
        {result &&
          (result.ok ? (
            <>
              <p>
                Get it by{" "}
                <strong>
                  {formatDate(result.earliest, { weekday: "short", day: "numeric", month: "short" })} –{" "}
                  {formatDate(result.latest, { weekday: "short", day: "numeric", month: "short" })}
                </strong>
              </p>
              <p className="text-xs text-muted">
                Includes {dispatchDays} {dispatchDays === 1 ? "day" : "days"} to print · {result.codAvailable ? "Cash on delivery available" : "Prepaid only for this PIN"} · Express available at checkout
              </p>
            </>
          ) : (
            <p className="text-sale">{result.error}</p>
          ))}
      </div>
    </div>
  );
}
