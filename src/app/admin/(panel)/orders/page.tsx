import { connection } from "next/server";
import { Suspense } from "react";
import { ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { OrdersTable } from "@/components/admin/OrderTools";
import { Empty, Loading } from "@/components/admin/ui";
import { listOrders } from "@/lib/admin/orders";
import { toOrderRow } from "@/lib/admin/order-rows";

export const metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader title="Orders" subtitle="Every order from the checkout. Click one to see the photos, move it along or ship it." />
      <Suspense fallback={<Loading />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  await connection();
  const sp = await searchParams;
  const orders = await listOrders();
  if (!orders.length)
    return <Empty Icon={ShoppingBag} title="No orders yet" text="When a customer checks out, their order appears here with their photos, address and payment. Place a test order in the store to try it." />;
  return <OrdersTable rows={orders.map(toOrderRow)} initialStage={typeof sp.stage === "string" ? sp.stage : "all"} />;
}
