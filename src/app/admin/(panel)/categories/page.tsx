import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { Loading, Pill } from "@/components/admin/ui";
import { realCategories } from "@/data/categories";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories" subtitle="How the shop is organised. Each card shows its sub-categories and how many products are in them." />
      <Suspense fallback={<Loading />}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  await connection();
  const { items } = await listAdminProducts();
  return (
    <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {realCategories.map((c) => {
        const inCat = items.filter((i) => i.product.category === c.slug || !!i.product.extraCategories?.includes(c.slug));
        const live = inCat.filter((i) => i.status === "published").length;
        return (
          <li key={c.slug} className="flex flex-col rounded-3xl bg-white p-5 ring-1 ring-line">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-brand-900">{c.name}</h2>
                <p className="text-sm text-muted">{c.blurb}</p>
              </div>
              <Pill tone={live ? "green" : "slate"}>{live} live</Pill>
            </div>
            <ul className="mt-4 flex-1 space-y-1.5">
              {c.subcategories.map((s) => {
                const n = inCat.filter((i) => i.product.subcategory === s.slug).length;
                return (
                  <li key={s.slug} className="flex items-center justify-between rounded-xl bg-surface/60 px-3 py-2 text-sm">
                    <span>{s.name}</span>
                    <span className="tabular-nums text-muted">{n}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 text-sm">
              <Link href={`/admin/products?category=${c.slug}`} className="font-semibold text-brand hover:underline">
                {inCat.length} products →
              </Link>
              <a href={`/category/${c.slug}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 font-semibold text-muted hover:text-ink">
                View in store <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
