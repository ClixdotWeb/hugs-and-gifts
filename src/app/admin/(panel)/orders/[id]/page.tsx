import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft, MapPin, MessageCircle, Printer } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { DeliveredButton, ItemCheckButtons, MarkPaidButton, NoteForm, ShipmentForm, StageControl, Thumb } from "@/components/admin/OrderTools";
import { PhotoViewer } from "@/components/admin/PhotoViewer";
import { Loading, Panel, Pill, StagePill, customerWhatsApp, fmtDate } from "@/components/admin/ui";
import { getOrder } from "@/lib/admin/orders";
import { itemImage } from "@/lib/admin/order-rows";
import { formatINR } from "@/lib/format";
import { isPersonalised } from "@/lib/shop-types";

export const metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <OrderView params={params} />
    </Suspense>
  );
}

async function OrderView({ params }: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const o = await getOrder(decodeURIComponent(id));
  if (!o) notFound();
  const a = o.address;
  const wa = (text: string) => customerWhatsApp(o.phone, text);
  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> All orders
      </Link>
      <PageHeader
        title={`Order ${o.id}`}
        subtitle={`Placed ${fmtDate(o.createdAt, true)}`}
        actions={
          <>
            <a href={wa(`Hi ${a.name.split(" ")[0]}, this is about your order ${o.id}.`)} target="_blank" rel="noreferrer" className="btn-outline px-4 py-2.5">
              <MessageCircle className="size-4" aria-hidden="true" /> WhatsApp customer
            </a>
            <Link href={`/admin/slip/${o.id}`} target="_blank" className="btn-primary px-4 py-2.5">
              <Printer className="size-4" aria-hidden="true" /> Packing slip
            </Link>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Items" subtitle={`${o.items.length} item${o.items.length === 1 ? "" : "s"} · check the photos before printing`}>
            <ul className="divide-y divide-line">
              {o.items.map((i) => {
                const photos = i.uploads?.photos ?? [];
                const check = o.itemChecks?.[i.id];
                return (
                  <li key={i.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex gap-4">
                      <Thumb src={itemImage(i)} size={88} />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-ink">{i.productName}</p>
                        <p className="text-sm text-muted">
                          {[i.sizeLabel, i.shapeLabel, i.finishLabel, i.optionsLabel].filter(Boolean).join(" · ")} · Qty {i.quantity} · {formatINR(i.unitPrice * i.quantity)}
                        </p>
                        {i.personalText && (
                          <p className="mt-1.5 rounded-xl bg-surface px-3 py-2 text-sm">
                            Text to print: <b>{i.personalText}</b>
                          </p>
                        )}
                        {i.lowResWarning && <Pill tone="amber" className="mt-2">Low-resolution photo — check before printing</Pill>}
                        {photos.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <PhotoViewer photos={photos} size={64} />
                            {i.uploads?.preview && (
                              <a href={i.uploads.preview} target="_blank" rel="noreferrer" className="self-center text-sm font-semibold text-brand hover:underline">
                                Finished design ↗
                              </a>
                            )}
                          </div>
                        )}
                        {isPersonalised(i) && check && (
                          <div className="mt-3">
                            <ItemCheckButtons id={o.id} itemId={i.id} check={check} whatsapp={wa(`Hi ${a.name.split(" ")[0]}, about your order ${o.id} (${i.productName}): the photo you sent is a little blurry for printing. Could you send a sharper copy here?`)} />
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Shipping">
            {o.shipment ? (
              <div className="mb-4 rounded-2xl bg-surface/70 p-4 text-sm">
                <p>
                  <b>{o.shipment.courier}</b> · {o.shipment.awb}
                </p>
                <p className="text-muted">
                  Shipped {fmtDate(o.shipment.shippedAt)}
                  {o.shipment.deliveredAt && ` · delivered ${fmtDate(o.shipment.deliveredAt)}`}
                </p>
                {o.shipment.trackingUrl && (
                  <a href={o.shipment.trackingUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
                    Track parcel ↗
                  </a>
                )}
              </div>
            ) : (
              <p className="mb-3 text-sm text-muted">Not shipped yet. Add the courier and tracking number when it goes out.</p>
            )}
            {o.stage !== "Cancelled" && <ShipmentForm id={o.id} courier={o.shipment?.courier} awb={o.shipment?.awb} trackingUrl={o.shipment?.trackingUrl} shipped={!!o.shipment} />}
            {o.stage === "Shipped" && (
              <div className="mt-3">
                <DeliveredButton id={o.id} />
              </div>
            )}
          </Panel>

          <Panel title="Notes & history">
            <NoteForm id={o.id} />
            <ul className="mt-5 space-y-3 border-l-2 border-line pl-4">
              {[...(o.notes ?? []).map((n) => ({ ...n, note: true })), ...(o.history ?? []).map((h) => ({ ...h, note: false }))]
                .sort((x, y) => y.at.localeCompare(x.at))
                .map((h, n) => (
                  <li key={n} className="text-sm">
                    <span className={h.note ? "font-semibold text-ink" : "text-ink"}>
                      {h.note && "📝 "}
                      {h.text}
                    </span>
                    <span className="block text-xs text-muted">{fmtDate(h.at, true)}</span>
                  </li>
                ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-muted">Now</span>
              <StagePill stage={o.stage} />
            </div>
            <StageControl id={o.id} stage={o.stage} />
          </Panel>

          <Panel title="Customer">
            <p className="font-semibold">{a.name}</p>
            <p className="text-sm text-muted">{o.phone}</p>
            <p className="text-sm text-muted">{o.email}</p>
            <p className="mt-3 flex gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
              <span>
                {a.line1}
                {a.line2 && `, ${a.line2}`}
                <br />
                {a.city}, {a.state} {a.pincode}
              </span>
            </p>
            <p className="mt-3 text-sm">
              <b>{o.delivery === "express" ? "Express" : "Standard"} delivery</b> · due by {fmtDate(o.estimatedDelivery)}
            </p>
          </Panel>

          <Panel title="Payment">
            <dl className="space-y-1.5 text-sm">
              {(
                [
                  ["Items", o.totals.subtotal],
                  o.totals.couponDiscount ? [`Coupon ${o.totals.couponCode ?? ""}`, -o.totals.couponDiscount] : null,
                  o.totals.credits ? ["Credits", -o.totals.credits] : null,
                  ["Delivery", o.totals.shipping],
                  o.totals.codFee ? ["COD fee", o.totals.codFee] : null,
                ].filter(Boolean) as [string, number][]
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <dt className="text-muted">{k}</dt>
                  <dd className="tabular-nums">{v < 0 ? `−${formatINR(-v)}` : formatINR(v)}</dd>
                </div>
              ))}
              <div className="flex justify-between border-t border-line pt-2 font-bold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(o.totals.total)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Pill tone={o.payment.status === "paid" ? "green" : "amber"}>
                {o.payment.method === "cod" ? "Cash on delivery" : "Online"} · {o.payment.status === "paid" ? "paid" : "not paid yet"}
              </Pill>
              {o.payment.reference && <span className="text-xs text-muted">Ref {o.payment.reference}</span>}
            </div>
            {o.payment.status !== "paid" && (
              <div className="mt-3">
                <MarkPaidButton id={o.id} />
              </div>
            )}
          </Panel>

          {o.returnRequest && (
            <Panel title="Return / reprint request">
              <p className="text-sm">
                <b>{o.returnRequest.reason}</b> — wants {o.returnRequest.resolution === "replacement" ? "a reprint" : o.returnRequest.resolution}
              </p>
              <p className="mt-1 text-sm text-muted">{o.returnRequest.details}</p>
              <Link href="/admin/returns" className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                Open in Returns & reprints
              </Link>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
