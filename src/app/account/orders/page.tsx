import type { Metadata } from "next";
import { OrdersList } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "My Orders", robots: { index: false } };

export default function OrdersPage() {
  return (
    <AccountShell title="My Orders">
      <OrdersList />
    </AccountShell>
  );
}
