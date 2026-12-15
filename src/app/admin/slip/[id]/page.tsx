import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/admin/PrintButton";
import { getOrder } from "@/lib/admin/orders";
import { DEFAULT_STORE, getSettings } from "@/lib/store-config";
import { formatINR } from "@/lib/format";

export const metadata = { title: "Packing slip" };

/** a printable packing slip / invoice for one order (A4 or A5) */
export default function SlipPage({ params }: PageProps<"/admin/slip/[id]">) {
  return (
    <Suspense fallback={null}>
      <Slip params={params} />
    </Suspense>
  );
}

async function Slip({ params }: Pick<PageProps<"/admin/slip/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const [o, store] = await Promise.all([getOrder(decodeURIComponent(id)), getSettings("store", DEFAULT_STORE)]);
  if (!o) notFound();
  const a = o.address;
  return (
    <div className="min-h-dvh bg-white p-6 text-[13px] text-black print:p-0">
      <div className="mx-auto max-w-[720px]">
        <div className="mb-4 flex justify-end print:hidden">
          <PrintButton />
        </div>
        <header className="flex items-start justify-between border-b-2 border-black pb-4">
          <div>
            <p className="font-heading text-2xl font-bold">{store.storeName}</p>
            <p className="whitespace-pre-line">{store.address}</p>
            <p>
              {store.phone} · {store.email}
            </p>
            {store.gstin && <p>GSTIN {store.gstin}</p>}
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">Order {o.id}</p>
            <p>
              Invoice {store.invoicePrefix}-{o.id.replace(/\D/g, "")}
            </p>
            <p>{new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
            <p className="mt-1 font-bold">{o.payment.method === "cod" ? `COLLECT ${formatINR(o.totals.total)} (COD)` : "PREPAID"}</p>
            {o.delivery === "express" && <p className="font-bold">EXPRESS</p>}
          </div>
        </header>
        <section className="grid grid-cols-2 gap-6 py-4">
          <div>
            <p className="text-xs font-bold uppercase">Ship to</p>
            <p className="text-base font-bold">{a.name}</p>
            <p>
              {a.line1}
              {a.line2 && <>, {a.line2}</>}
            </p>
            <p>
              {a.city}, {a.state} — <b>{a.pincode}</b>
            </p>
            <p>Phone {a.phone || o.phone}</p>
          </div>
          {o.shipment && (
            <div>
              <p className="text-xs font-bold uppercase">Courier</p>
              <p className="text-base font-bold">{o.shipment.courier}</p>
              <p>AWB {o.shipment.awb}</p>
            </div>
          )}
        </section>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-y border-black">
              <th className="py-2">Item</th>
              <th className="py-2 text-center">Qty</th>
              <th className="py-2 text-right">Price</th>
              <th className="py-2 text-center">Packed</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className="border-b border-gray-300">
                <td className="py-2">
                  <b>{i.productName}</b>
                  <span className="block text-xs">{[i.sizeLabel, i.shapeLabel, i.finishLabel, i.optionsLabel].filter(Boolean).join(" · ")}</span>
                  {i.personalText && <span className="block text-xs">Text: {i.personalText}</span>}
                </td>
                <td className="py-2 text-center">{i.quantity}</td>
                <td className="py-2 text-right">{formatINR(i.unitPrice * i.quantity)}</td>
                <td className="py-2 text-center">☐</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-3 w-64 space-y-1">
          <div className="flex justify-between">
            <dt>Items</dt>
            <dd>{formatINR(o.totals.subtotal)}</dd>
          </div>
          {o.totals.couponDiscount > 0 && (
            <div className="flex justify-between">
              <dt>Discount</dt>
              <dd>−{formatINR(o.totals.couponDiscount)}</dd>
            </div>
          )}
          {o.totals.credits > 0 && (
            <div className="flex justify-between">
              <dt>Credits</dt>
              <dd>−{formatINR(o.totals.credits)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>Delivery{o.totals.codFee ? " + COD" : ""}</dt>
            <dd>{formatINR(o.totals.shipping + o.totals.codFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-black pt-1 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatINR(o.totals.total)}</dd>
          </div>
        </dl>
        {store.packingNote && <p className="mt-8 rounded-lg border border-dashed border-gray-400 p-4 text-center italic">{store.packingNote}</p>}
      </div>
    </div>
  );
}
