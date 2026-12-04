import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/layout/StaticPage";

export const metadata: Metadata = {
  title: "Cancellations & Returns",
  description: "Our 30-day promise: free reprints or refunds for damaged, faulty or misprinted orders.",
  alternates: { canonical: "/returns" },
};

export default function ReturnsPolicyPage() {
  return (
    <StaticPage title="Cancellations & Returns" updated="1 December 2026" intro="If something isn't right, we'll make it right.">
      <h2>Our 30-day promise</h2>
      <p>
        If your order arrives damaged, faulty, misprinted or different from what you ordered, tell us within 30 days of delivery. Choose a free
        reprint, a full refund, or store credit worth 10% more.
      </p>
      <h2>How to request a return</h2>
      <ol className="list-decimal pl-5">
        <li>
          Go to <Link href="/account/returns">Return Order</Link> (or My Orders → Return / reprint).
        </li>
        <li>Choose the items and tell us what went wrong. A photo helps — you can send it on WhatsApp.</li>
        <li>We review requests within 24 hours. Most reprints ship within 3 working days.</li>
      </ol>
      <p>For damaged items you usually don&apos;t need to send anything back.</p>
      <h2>Change of mind</h2>
      <p>
        Because every item is personalised just for you, we can&apos;t accept returns for a change of mind or for issues caused by the uploaded photo
        itself (for example a low-resolution image printed after our warning).
      </p>
      <h2>Cancellations</h2>
      <p>
        You can cancel from <Link href="/account/orders">My Orders</Link> until your order enters printing — usually a couple of hours after you
        place it. Prepaid orders are refunded in full.
      </p>
      <h2>Refund timelines</h2>
      <ul>
        <li>UPI, cards and net banking: 5–7 working days after approval.</li>
        <li>Store credit: instant.</li>
        <li>Cash on delivery orders: refunded to your bank account or UPI ID.</li>
      </ul>
    </StaticPage>
  );
}
