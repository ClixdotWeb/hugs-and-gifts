import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/layout/StaticPage";
import { TrustBadges } from "@/components/ui/TrustBadges";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "About Us",
  description: `The story behind ${brand.name}: a homegrown studio printing personalised photo gifts since ${brand.foundedYear}.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <StaticPage title={`About ${brand.name}`} intro="We turn the photos you love into things you can hold, hang and give.">
      <h2>How it started</h2>
      <p>
        In {brand.foundedYear} we noticed something: everyone had thousands of photos, but almost none of them ever left a phone. So we set up a
        small studio with one printer and a simple promise — make it easy to turn a favourite picture into something beautiful, and print it
        well enough that people keep it for years.
      </p>
      <h2>What we do today</h2>
      <p>
        Our team designs, prints, cuts, frames and packs every order in our own studio. That means we can check each piece by hand before it
        leaves, and fix anything that isn&apos;t right. We make wall art, frames, albums, mugs, cushions, phone cases, apparel and a growing
        range of business essentials.
      </p>
      <h2>What we care about</h2>
      <ul>
        <li>
          <strong>Quality you can feel.</strong> Archival inks, solid materials and colour-checked printing.
        </li>
        <li>
          <strong>Design that&apos;s easy.</strong> An editor that works on any phone, with honest warnings when a photo is too small.
        </li>
        <li>
          <strong>Service that owns mistakes.</strong> If something&apos;s wrong, we reprint or refund. See our <Link href="/returns">returns policy</Link>.
        </li>
      </ul>
      <div className="not-prose my-8">
        <TrustBadges className="rounded-3xl border border-line p-6" />
      </div>
      <h2>Talk to us</h2>
      <p>
        Questions, bulk orders or ideas for a new product? <Link href="/contact">Get in touch</Link> — a real person will reply.
      </p>
    </StaticPage>
  );
}
