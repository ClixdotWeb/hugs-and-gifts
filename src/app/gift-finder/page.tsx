import type { Metadata } from "next";
import { Suspense } from "react";
import { GiftFinder } from "@/components/finder/finders";
import { FinderBanner } from "@/components/finder/FinderBanner";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Gift Finder",
  description: "Find the perfect personalised gift: choose the occasion, who it's for and your budget.",
  alternates: { canonical: "/gift-finder" },
};

export default function GiftFinderPage() {
  return (
    <div className="container-x pb-10">
      <Breadcrumbs items={[{ name: "Gifting", href: "/category/gifting" }, { name: "Gift Finder" }]} />
      <FinderBanner
        eyebrow="Gifting made easy"
        title="Gift Finder"
        blurb="Tell us a little about them and we'll do the shortlisting."
        image="/placeholders/category-gifting.webp"
        note="3 quick questions · Under a minute"
        className="mb-6 sm:mb-8"
      />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <LiveGiftFinder />
      </Suspense>
    </div>
  );
}

/** the finder over the live catalogue, so products added in the dashboard are suggested too */
async function LiveGiftFinder() {
  return <GiftFinder products={await getCatalog()} />;
}
