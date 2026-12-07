import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="container-x py-6">
      <h1 className="mb-5 text-2xl sm:text-[32px] lg:text-4xl">Your cart</h1>
      <CartView />
    </div>
  );
}
