import { connection } from "next/server";
import { Suspense } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Loading, Panel } from "@/components/admin/ui";
import { DEFAULT_PAYMENTS, getSettings } from "@/lib/store-config";

export const metadata = { title: "Payments" };

export default function PaymentSettingsPage() {
  return (
    <>
      <PageHeader title="Payments" subtitle="How customers can pay." />
      <Suspense fallback={<Loading />}>
        <Payments />
      </Suspense>
    </>
  );
}

async function Payments() {
  await connection();
  const key = process.env.RAZORPAY_KEY_ID ?? "";
  const connected = !!key && !!process.env.RAZORPAY_KEY_SECRET;
  return (
    <div className="space-y-6">
      <Panel title="Online payments (Razorpay)">
        {connected ? (
          <p className="flex items-start gap-2 text-sm">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#11795C]" aria-hidden="true" />
            <span>
              Connected with a <b>{key.startsWith("rzp_test_") ? "test" : "live"}</b> key ({key.slice(0, 12)}…). Cards, UPI, net banking and wallets work at checkout.
              {key.startsWith("rzp_test_") && " Test keys take no real money — switch to live keys in .env.local when you launch."}
            </span>
          </p>
        ) : (
          <p className="flex items-start gap-2 text-sm">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>
              Not connected: checkout shows a practice payment screen. Add <code className="rounded bg-surface px-1">RAZORPAY_KEY_ID</code> and <code className="rounded bg-surface px-1">RAZORPAY_KEY_SECRET</code> to .env.local and restart the site.
            </span>
          </p>
        )}
      </Panel>
      <SettingsForm which="payments" initial={{ ...(await getSettings("payments", DEFAULT_PAYMENTS)) }} />
    </div>
  );
}
