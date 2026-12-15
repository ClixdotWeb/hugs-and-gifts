import { connection } from "next/server";
import { Suspense } from "react";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { CustomersTable, type CustomerRow } from "@/components/admin/CustomersTable";
import { Empty, Loading } from "@/components/admin/ui";
import { listOrders } from "@/lib/admin/orders";
import { listRecords } from "@/lib/admin/store";
import type { Subscriber } from "@/lib/shop-types";

export const metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone who has ordered, with what they bought and how much they've spent." />
      <Suspense fallback={<Loading />}>
        <Customers />
      </Suspense>
    </>
  );
}

async function Customers() {
  await connection();
  const [orders, subs] = await Promise.all([listOrders(), listRecords<Subscriber>("newsletter")]);
  const subscribed = new Set(subs.filter((s) => s.data.status === "Subscribed").map((s) => s.id));
  const byKey = new Map<string, CustomerRow>();
  // oldest first, so the newest order's name and address win
  for (const o of [...orders].reverse()) {
    const key = o.phone.replace(/\D/g, "").slice(-10) || o.email.toLowerCase();
    const c = byKey.get(key) ?? { key, name: "", phone: o.phone, email: "", city: "", orders: [], spent: 0, lastOrder: "", subscribed: false };
    c.name = o.address.name || c.name;
    c.email = o.email || c.email;
    c.city = o.address.city || c.city;
    c.orders.unshift({ id: o.id, createdAt: o.createdAt, total: o.totals.total, stage: o.stage });
    if (o.stage !== "Cancelled") c.spent += o.totals.total;
    c.lastOrder = o.createdAt;
    c.subscribed = subscribed.has(c.email.toLowerCase());
    byKey.set(key, c);
  }
  const rows = [...byKey.values()];
  if (!rows.length) return <Empty Icon={Users} title="No customers yet" text="Customers appear here after their first order." />;
  return <CustomersTable rows={rows} />;
}
