import type { Metadata } from "next";
import { StaticPage } from "@/components/layout/StaticPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

/* TODO(brand): have this policy reviewed against the DPDP Act 2023 before launch. */
export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy" updated="1 December 2026" intro="What we collect, why, and the choices you have.">
      <h2>What we collect</h2>
      <ul>
        <li>Contact details — name, mobile number, email and delivery addresses.</li>
        <li>Order details — what you bought, your designs and the photos you upload for printing.</li>
        <li>Payment confirmations from our payment partner. We never see or store full card numbers.</li>
        <li>Basic usage data, such as pages visited, to keep the site working and improve it.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To print, pack and deliver your order, and keep you updated about it.</li>
        <li>To provide customer support, process returns and prevent fraud.</li>
        <li>To send offers — only if you opt in, and you can opt out any time.</li>
      </ul>
      <h2>Your photos</h2>
      <p>
        Photos are used only to make your order. While you design, they stay in your browser. Once an order ships, we delete uploaded photos from
        our production systems within 90 days unless you ask us to keep them for a reorder.
      </p>
      <h2>Who we share it with</h2>
      <p>
        Only service providers who help us run the business — payment processing, courier partners and SMS/email providers — and only what they
        need. We don&apos;t sell your personal data.
      </p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal data, or withdraw consent, by emailing <a href={`mailto:${brand.email}`}>{brand.email}</a>.
        We&apos;ll respond within 30 days.
      </p>
      <h2>Cookies and local storage</h2>
      <p>We use essential browser storage to remember your cart, saved designs and login. We don&apos;t use third-party advertising cookies.</p>
    </StaticPage>
  );
}
