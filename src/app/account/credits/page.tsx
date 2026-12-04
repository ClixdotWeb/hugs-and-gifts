import type { Metadata } from "next";
import { CreditsView } from "@/components/account/AccountPages";
import { AccountShell } from "@/components/account/AccountShell";

export const metadata: Metadata = { title: "Your Credits", robots: { index: false } };

export default function CreditsPage() {
  return (
    <AccountShell title="Your Credits">
      <CreditsView />
    </AccountShell>
  );
}
