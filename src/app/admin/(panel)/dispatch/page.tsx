import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Printer, Truck } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { DeliveredButton, ShipmentForm } from "@/components/admin/OrderTools";
import { Empty, Loading, Panel, Pill, fmtDate } from "@/components/admin/ui";
import { listOrders } from "@/lib/admin/orders";
import { DEFAULT_SHIPPING, getSettings } from "@/lib/store-config";
import { formatINR } from "@/lib/format";

export const metadata = { title: "Dispatch" };

export default function DispatchPage() {
  return (
    <>
      <PageHeader title="Dispatch" subtitle="Packed orders ready to hand to the courier, and parcels on their way." />
      <Suspense fallback={<Loading />}>
        <Dispatch />
      </Suspense>
    </>
  );
}

async function Dispatch() {
  await connection();
  const [orders, shipping] = await Promise.all([listOrders(), getSettings("shipping", DEFAULT_SHIPPING)]);
  const ready = orders.filter((o) => o.stage === "Packed").reverse();
  const moving = orders.filter((o) => o.stage === "Shipped");
  return (
    <div className="space-y-6">
      <Panel title={`Ready to ship (${ready.length})`} subtitle="Print the packing slip, stick on the label, then add the tracking number.">
        {ready.length === 0 ? (
          <Empty Icon={Truck} title="Nothing to ship" text="Orders appear here when they reach Packed on the Production board." />
        ) : (
          <ul className="divide-y divide-line">
            {ready.map((o) => (
              <li key={o.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 lg:grid-cols-[1fr_1.4fr]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/orders/${o.id}`} className="font-bold text-brand hover:underline">
                      {o.id}
                    </Link>
                    {o.delivery === "express" && <Pill tone="red">Express</Pill>}
                    {o.payment.method === "cod" && <Pill tone="amber">COD · collect {formatINR(o.totals.total)}</Pill>}
                  </div>
                  <p className="mt-1 text-sm">
                    {o.address.name} · {o.address.city} {o.address.pincode}
                  </p>
                  <p className="text-xs text-muted">Due {fmtDate(o.estimatedDelivery)}</p>
                  <Link href={`/admin/slip/${o.id}`} target="_blank" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
                    <Printer className="size-4" aria-hidden="true" /> Packing slip
                  </Link>
                </div>
                <ShipmentForm id={o.id} courier={shipping.defaultCourier} compact />
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title={`On the way (${moving.length})`}>
        {moving.length === 0 ? (
          <p className="text-sm text-muted">No parcels in transit.</p>
        ) : (
          <ul className="divide-y divide-line">
            {moving.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/admin/orders/${o.id}`} className="font-bold text-brand hover:underline">
                    {o.id}
                  </Link>
                  <span className="ml-2 text-sm">
                    {o.address.name} · {o.address.city}
                  </span>
                  <p className="text-xs text-muted">
                    {o.shipment?.courier} {o.shipment?.awb} · shipped {fmtDate(o.shipment?.shippedAt)}
                    {o.shipment?.trackingUrl && (
                      <>
                        {" · "}
                        <a href={o.shipment.trackingUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
                          track ↗
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <DeliveredButton id={o.id} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
