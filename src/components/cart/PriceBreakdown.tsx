import type { computeTotals } from "@/lib/pricing";
import { formatINR } from "@/lib/format";

function Row({ label, value, tone }: { label: React.ReactNode; value: string; tone?: "save" | "bold" }) {
  return (
    <div className={`flex justify-between gap-4 ${tone === "bold" ? "text-base font-bold" : "text-sm"}`}>
      <dt className={tone === "save" ? "text-success" : "text-muted"}>{label}</dt>
      <dd className={tone === "save" ? "text-success" : ""}>{value}</dd>
    </div>
  );
}

export function PriceBreakdown({ t, shippingNote }: { t: ReturnType<typeof computeTotals>; shippingNote?: string }) {
  return (
    <dl className="space-y-2">
      <Row label="Total MRP" value={formatINR(t.mrpTotal)} />
      {t.productSavings > 0 && <Row label="Discount on MRP" value={`− ${formatINR(t.productSavings)}`} tone="save" />}
      <Row label="Subtotal" value={formatINR(t.subtotal)} />
      {t.couponDiscount > 0 && <Row label={`Coupon (${t.coupon?.code})`} value={`− ${formatINR(t.couponDiscount)}`} tone="save" />}
      {t.credits > 0 && <Row label="Credits used" value={`− ${formatINR(t.credits)}`} tone="save" />}
      <Row label={<>Delivery{shippingNote && <span className="block text-xs">{shippingNote}</span>}</>} value={t.shipping === 0 ? "FREE" : formatINR(t.shipping)} />
      {t.codFee > 0 && <Row label="Cash on delivery fee" value={formatINR(t.codFee)} />}
      <div className="border-t border-line pt-2">
        <Row label="Total to pay" value={formatINR(t.total)} tone="bold" />
      </div>
      {t.productSavings + t.couponDiscount + t.credits > 0 && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-center text-sm font-semibold text-success">
          You save {formatINR(t.productSavings + t.couponDiscount + t.credits)} on this order
        </p>
      )}
    </dl>
  );
}
