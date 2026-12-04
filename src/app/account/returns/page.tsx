import type { Metadata } from "next";
import { Suspense } from "react";
import { ReturnsView } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Return Order", robots: { index: false } };

export default function ReturnsPage() {
  return (
    <AccountShell title="Return an order">
      <Suspense>
        <ReturnsView />
      </Suspense>
    </AccountShell>
  );
}
