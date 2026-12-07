import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotoTools } from "@/components/tools/PhotoTools";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = {
  title: "Free Photo Tools — Crop, Collage & Passport Photo",
  description: "Free in-browser photo tools: crop and resize, make a collage, and create a print-ready passport photo sheet. Your photos never leave your device.",
  alternates: { canonical: "/photo-tools" },
};

export default function PhotoToolsPage() {
  return (
    <div className="container-x pb-12">
      <Breadcrumbs items={[{ name: "Free Photo Tools" }]} />
      <h1 className="text-2xl sm:text-[32px] lg:text-4xl">Free photo tools</h1>
      <p className="mt-1 text-muted">Simple, private and free. Everything happens in your browser — nothing is uploaded.</p>
      <Suspense fallback={<div className="mt-6 h-96 animate-pulse rounded-2xl bg-surface" />}>
        <PhotoTools />
      </Suspense>
    </div>
  );
}
