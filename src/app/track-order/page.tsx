import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderView } from "@/components/account/TrackOrderView";

export const metadata: Metadata = {
  title: "Track your order",
  description: "Check the status of your personalised order — from printing to your doorstep.",
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return (
    <div className="container-x max-w-3xl py-8">
      <h1 className="text-2xl sm:text-[32px] lg:text-4xl">Track your order</h1>
      <p className="mt-1 text-muted">Enter your order number and the mobile number used at checkout.</p>
      <Suspense fallback={<div className="mt-6 h-40 animate-pulse rounded-2xl bg-surface" />}>
        <TrackOrderView />
      </Suspense>
    </div>
  );
}
