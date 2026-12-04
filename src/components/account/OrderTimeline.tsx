"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/format";
import { ORDER_STEPS, orderProgress, type Order } from "@/lib/orders";

export function OrderTimeline({ order }: { order: Order }) {
  const { stepIndex, status } = orderProgress(order);
  if (status === "Cancelled") return <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-sale">This order was cancelled.</p>;
  return (
    <ol className="grid grid-cols-6 gap-1" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className="flex flex-col items-center text-center" aria-current={i === stepIndex ? "step" : undefined}>
          <span className="flex w-full items-center">
            <span className={cn("h-0.5 flex-1", i === 0 ? "opacity-0" : i <= stepIndex ? "bg-success" : "bg-line")} />
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-white", i <= stepIndex ? "bg-success" : "bg-line")}>
              {i <= stepIndex && <Check className="size-3.5" aria-hidden="true" />}
            </span>
            <span className={cn("h-0.5 flex-1", i === ORDER_STEPS.length - 1 ? "opacity-0" : i < stepIndex ? "bg-success" : "bg-line")} />
          </span>
          <span className={cn("mt-1 text-[10px] leading-tight sm:text-xs", i === stepIndex ? "font-bold text-ink" : "text-muted")}>{s}</span>
        </li>
      ))}
    </ol>
  );
}
