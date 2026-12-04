import type { Metadata } from "next";
import { AddressesView } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Saved Addresses", robots: { index: false } };

export default function AddressesPage() {
  return (
    <AccountShell title="Saved addresses">
      <AddressesView />
    </AccountShell>
  );
}
