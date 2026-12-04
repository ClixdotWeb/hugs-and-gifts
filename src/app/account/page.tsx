import type { Metadata } from "next";
import { AccountDashboard } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default function AccountPage() {
  return (
    <AccountShell title="My Account">
      <AccountDashboard />
    </AccountShell>
  );
}
