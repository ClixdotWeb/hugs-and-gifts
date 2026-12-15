import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { Loading, Panel, Pill } from "@/components/admin/ui";
import { categories } from "@/data/categories";
import { COLLECTIONS } from "@/data/collections";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata = { title: "Collections" };

export default function CollectionsPage() {
  return (
    <>
      <PageHeader title="Collections" subtitle="Curated sets and landing pages: what's in each one and where it lives on the site." />
      <Suspense fallback={<Loading />}>
        <Collections />
      </Suspense>
    </>
  );
}

async function Collections() {
  await connection();
  const { items } = await listAdminProducts();
  const live = items.filter((i) => i.status === "published");
  const names = new Map(items.map((i) => [i.product.slug, i.product.name]));
  const curated = [
    { name: "Popular products", href: "/category/popular-products", count: live.filter((i) => i.product.popular).length, how: "Products marked Popular in their editor" },
    { name: "New in", href: "/category/new-in", count: live.filter((i) => i.product.newIn).length, how: "Products marked New in their editor" },
    ...categories.filter((c) => c.kind === "collection" && !["popular-products", "new-in"].includes(c.slug)).map((c) => ({ name: c.name, href: `/category/${c.slug}`, count: undefined, how: c.blurb })),
  ];
  return (
    <div className="space-y-6">
      <Panel title="Shop sections" subtitle="Filled automatically from your products">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {curated.map((c) => (
            <li key={c.href} className="rounded-2xl bg-surface/60 p-4">
              <div className="flex items-center justify-between">
                <p className="font-bold">{c.name}</p>
                {c.count !== undefined && <Pill tone="blue">{c.count} products</Pill>}
              </div>
              <p className="mt-1 text-sm text-muted">{c.how}</p>
              <a href={c.href} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                View <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title={`Landing pages (${COLLECTIONS.length})`} subtitle="Rich pages for a product family: banner, highlights, steps, products and FAQs">
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {COLLECTIONS.map((c) => (
            <li key={c.slug} className="overflow-hidden rounded-2xl ring-1 ring-line">
              <div className="relative aspect-[16/7] bg-surface">
                <Image src={c.image} alt="" fill sizes="400px" className="object-cover" />
              </div>
              <div className="p-4">
                <p className="font-bold">{c.title}</p>
                <p className="line-clamp-2 text-sm text-muted">{c.tagline}</p>
                <p className="mt-2 text-xs text-muted">
                  {c.products.length} product{c.products.length === 1 ? "" : "s"}: {c.products.map((s) => names.get(s) ?? s).slice(0, 3).join(", ")}
                  {c.products.length > 3 && "…"}
                </p>
                <div className="mt-3 flex gap-3 text-sm">
                  <a href={`/collections/${c.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                    View page <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                  {c.products[0] && (
                    <Link href={`/admin/products/${c.products[0]}`} className="font-semibold text-muted hover:text-ink">
                      Edit main product
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
