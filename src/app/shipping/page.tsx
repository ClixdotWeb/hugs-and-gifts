import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/StaticPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: `Delivery times, charges and tracking for ${brand.name} orders across India.`,
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  return (
    <StaticPage title="Shipping Policy" updated="1 December 2026" intro="Everything about getting your order to your door.">
      <h2>Production time</h2>
      <p>Every item is made to order. Most products are printed and checked within 1–3 working days; photo books and large sets can take up to 5.</p>
      <h2>Delivery time</h2>
      <ul>
        <li>Metro cities: 2–3 days after dispatch.</li>
        <li>Most other locations: 3–5 days after dispatch.</li>
        <li>Remote areas, including parts of the North-East and islands: 5–8 days.</li>
      </ul>
      <p>Enter your PIN code on any product page to see an estimated delivery date.</p>
      <h2>Charges</h2>
      <ul>
        <li>Free standard delivery on orders above ₹{brand.freeShippingThreshold}.</li>
        <li>₹{brand.shippingFee} for standard delivery on smaller orders.</li>
        <li>Express delivery: ₹{brand.expressFee} extra — we prioritise printing and use a faster courier.</li>
        <li>Cash on delivery: ₹{brand.codFee} handling fee, where available.</li>
      </ul>
      <h2>Tracking</h2>
      <p>You&apos;ll receive tracking by SMS and email once your order ships. You can also check status any time on our Track Order page.</p>
      <h2>Missed deliveries</h2>
      <p>Couriers attempt delivery up to three times. If a parcel returns to us, we&apos;ll contact you to arrange re-delivery (a re-shipping fee may apply).</p>
    </StaticPage>
  );
}
