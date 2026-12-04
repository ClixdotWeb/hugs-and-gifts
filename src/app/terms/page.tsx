import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/layout/StaticPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

/* TODO(brand): have these terms reviewed by your legal adviser before launch. */
export default function TermsPage() {
  return (
    <StaticPage title="Terms & Conditions" updated="1 December 2026" intro={`These terms apply when you use this website or buy from ${brand.name}.`}>
      <h2>1. Your order</h2>
      <p>
        When you place an order, you make an offer to buy the products in your cart. We accept it when we send your order confirmation. Prices
        are shown in Indian rupees and include applicable taxes unless stated otherwise.
      </p>
      <h2>2. Your content</h2>
      <p>
        You confirm that you own, or have permission to use, every photo and piece of text you upload, and that it doesn&apos;t infringe anyone
        else&apos;s rights or break the law. We may refuse to print content that is offensive, unlawful or infringes intellectual property, and
        will refund you if we do.
      </p>
      <p>You keep ownership of your content. You give us a limited licence to use it only to make and deliver your order.</p>
      <h2>3. Colours and appearance</h2>
      <p>
        Screens display colour differently, so small variations between your screen and the printed product are normal. Previews are a guide to
        layout and are not an exact colour proof.
      </p>
      <h2>4. Delivery</h2>
      <p>
        Delivery dates are estimates. See our <Link href="/shipping">shipping policy</Link> for details.
      </p>
      <h2>5. Cancellations and returns</h2>
      <p>
        Because products are made to order, cancellations and returns follow our <Link href="/returns">returns policy</Link>. This does not affect
        your statutory rights.
      </p>
      <h2>6. Credits and coupons</h2>
      <p>Credits and coupons have no cash value, can&apos;t be transferred, and may carry expiry dates or minimum order values shown at the time of use.</p>
      <h2>7. Liability</h2>
      <p>
        We are responsible for losses that are a foreseeable result of our breaking these terms. Our total liability for any order is limited
        to the amount you paid for it, except where the law does not allow such a limit.
      </p>
      <h2>8. Governing law</h2>
      <p>These terms are governed by the laws of India. Courts at the city of our registered office have jurisdiction.</p>
      <h2>9. Contact</h2>
      <p>
        Questions about these terms? Email <a href={`mailto:${brand.email}`}>{brand.email}</a>.
      </p>
    </StaticPage>
  );
}
