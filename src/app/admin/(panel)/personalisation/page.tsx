import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { Thumb } from "@/components/admin/OrderTools";
import { PhotoViewer } from "@/components/admin/PhotoViewer";
import { QueueActions } from "@/components/admin/QueueActions";
import { Empty, Loading, customerWhatsApp } from "@/components/admin/ui";
import { listOrders } from "@/lib/admin/orders";

export const metadata = { title: "Personalisation queue" };

export default function PersonalisationPage() {
  return (
    <>
      <PageHeader title="Personalisation queue" subtitle="Check each customer's photo and text. Approve it to send it to print." />
      <Suspense fallback={<Loading />}>
        <Queue />
      </Suspense>
    </>
  );
}

/** how long ago, in plain words */
const ago = (iso: string) => {
  const h = (Date.now() - new Date(iso).getTime()) / 36e5;
  if (h < 1) return "just now";
  if (h < 24) return `${Math.floor(h)} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};

async function Queue() {
  await connection();
  // oldest first, one card per order with only the items still to check
  const orders = (await listOrders())
    .filter((o) => o.stage !== "Cancelled")
    .reverse()
    .map((o) => ({ o, items: o.items.filter((i) => o.itemChecks?.[i.id] && o.itemChecks[i.id] !== "approved") }))
    .filter((x) => x.items.length);
  const count = orders.reduce((n, x) => n + x.items.length, 0);
  if (!count) return <Empty Icon={CheckCircle2} title="All caught up" text="Every customer photo has been checked. New personalised orders appear here automatically." />;

  return (
    <div className="max-w-4xl space-y-4">
      <p className="text-sm font-semibold text-muted">
        {count} item{count === 1 ? "" : "s"} to check
      </p>
      {orders.map(({ o, items }) => {
        const first = o.address.name.split(" ")[0];
        return (
          <section key={o.id} className="rounded-3xl bg-white ring-1 ring-line">
            <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-3">
              <p className="font-bold text-ink">
                {o.address.name}
                <Link href={`/admin/orders/${o.id}`} className="ml-2 text-sm font-semibold text-brand hover:underline">
                  {o.id}
                </Link>
              </p>
              <p className="text-sm text-muted">{ago(o.createdAt)}</p>
            </header>
            <ul className="divide-y divide-line">
              {items.map((i) => {
                const photos = i.uploads?.photos ?? [];
                const small = photos.some((p) => p.width * p.height < 1_500_000) || i.lowResWarning;
                return (
                  <li key={i.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                    {/* the customer's photo is what needs checking: click it to look closer */}
                    <div className="flex shrink-0 gap-2">
                      {photos.length ? (
                        <PhotoViewer photos={photos} firstSize={96} size={56} max={3} />
                      ) : (
                        <Thumb src={i.uploads?.preview ?? i.thumbnail ?? i.image} size={96} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {i.productName} <span className="font-normal text-muted">· {i.quantity > 1 ? `${i.quantity} pcs` : i.sizeLabel}</span>
                      </p>
                      {i.personalText && <p className="mt-1 text-[15px]">“{i.personalText}”</p>}
                      {small && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                          <TriangleAlert className="size-4" aria-hidden="true" /> Photo is small and may print blurry
                        </p>
                      )}
                    </div>
                    <QueueActions
                      id={o.id}
                      itemId={i.id}
                      check={o.itemChecks[i.id]}
                      whatsapp={customerWhatsApp(o.phone, `Hi ${first}, about your order ${o.id} (${i.productName}): the photo you sent is a little blurry for printing. Could you send a sharper copy here?`)}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
