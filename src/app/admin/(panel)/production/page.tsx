import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { StageStepper, Thumb } from "@/components/admin/OrderTools";
import { Loading, STAGE_TONE, TONE_CLASS, fmtDate } from "@/components/admin/ui";
import { listOrders } from "@/lib/admin/orders";
import { itemImage } from "@/lib/admin/order-rows";
import { PRODUCTION_STAGES } from "@/lib/shop-types";
import { cn } from "@/lib/format";

export const metadata = { title: "Production" };

const dueWithinTwoDays = (iso: string) => new Date(iso).getTime() - Date.now() < 2 * 864e5;

export default function ProductionPage() {
  return (
    <>
      <PageHeader title="Production" subtitle="What's being made, stage by stage. Move an order along with the arrow when it's done." />
      <Suspense fallback={<Loading />}>
        <Board />
      </Suspense>
    </>
  );
}

async function Board() {
  await connection();
  const orders = (await listOrders()).filter((o) => PRODUCTION_STAGES.includes(o.stage)).reverse();
  return (
    <div className="no-scrollbar -mx-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
      <div className="grid min-w-[1300px] grid-cols-6 gap-3">
        {PRODUCTION_STAGES.map((stage) => {
          const list = orders.filter((o) => o.stage === stage);
          return (
            <section key={stage} className="flex flex-col rounded-3xl bg-white/70 p-3 ring-1 ring-line">
              <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-bold">
                <span className={cn("rounded-full px-2.5 py-1 text-xs", TONE_CLASS[STAGE_TONE[stage]])}>{stage}</span>
                <span className="tabular-nums text-muted">{list.length}</span>
              </h2>
              <ul className="space-y-2.5">
                {list.map((o) => {
                  const late = dueWithinTwoDays(o.estimatedDelivery);
                  return (
                    <li key={o.id} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-line">
                      <div className="mb-2 flex items-center justify-between">
                        <Link href={`/admin/orders/${o.id}`} className="text-sm font-bold text-brand hover:underline">
                          {o.id}
                        </Link>
                        {o.delivery === "express" && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">Express</span>}
                      </div>
                      <div className="mb-2 flex gap-2">
                        {o.items.slice(0, 3).map((i) => (
                          <Thumb key={i.id} src={itemImage(i)} size={40} />
                        ))}
                      </div>
                      <p className="line-clamp-2 text-xs text-ink">{o.items.map((i) => `${i.productName}${i.quantity > 1 ? ` ×${i.quantity}` : ""}`).join(", ")}</p>
                      <p className={cn("mb-2.5 mt-1 text-[11px]", late ? "font-bold text-red-700" : "text-muted")}>Due {fmtDate(o.estimatedDelivery)}</p>
                      <StageStepper id={o.id} stage={o.stage} order={PRODUCTION_STAGES} />
                    </li>
                  );
                })}
                {!list.length && <li className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Nothing here</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
