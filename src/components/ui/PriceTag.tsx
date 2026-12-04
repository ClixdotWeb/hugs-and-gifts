import { cn, formatINR } from "@/lib/format";

/**
 * Shows "From ₹X", a sale price with the original struck through, and an optional unit ("Each", "Each Pack").
 */
export function PriceTag({
  price,
  mrp,
  from,
  unit,
  size = "md",
  hideOff = false,
  className,
}: {
  price: number;
  mrp?: number;
  from?: boolean;
  unit?: string;
  size?: "sm" | "md" | "lg";
  /** hide the "x% off" text (e.g. when a discount badge is already shown) */
  hideOff?: boolean;
  className?: string;
}) {
  const onSale = mrp !== undefined && mrp > price;
  const off = onSale ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const big = { sm: "text-base", md: "text-lg", lg: "text-3xl tracking-tight" }[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      {from && <span className="text-xs font-medium text-muted">From</span>}
      <span className={cn("font-sans font-bold tabular-nums text-ink", big)}>
        <span className="sr-only">{onSale ? "Sale price " : "Price "}</span>
        {formatINR(price)}
      </span>
      {onSale && (
        <>
          <span className="text-xs text-muted line-through">
            <span className="sr-only">Original price </span>
            {formatINR(mrp)}
          </span>
          {!hideOff && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-success">{off}% off</span>}
        </>
      )}
      {unit && <span className="text-xs text-muted">/ {unit}</span>}
    </div>
  );
}
