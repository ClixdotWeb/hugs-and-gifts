import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout/CheckoutView";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="container-x py-6">
      <h1 className="mb-5 text-2xl sm:text-[32px] lg:text-4xl">Checkout</h1>
      <CheckoutView />
    </div>
  );
}
