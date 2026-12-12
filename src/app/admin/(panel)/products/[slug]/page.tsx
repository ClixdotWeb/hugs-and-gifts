import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { dbConfigured } from "@/lib/admin/db";
import { knownTypes, saveNote } from "@/lib/admin/editor-init";
import { getAdminProduct } from "@/lib/admin/products";

export const metadata = { title: "Edit product" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[slug]">) {
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft className="size-4" aria-hidden="true" /> Products
      </Link>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
        <EditProduct params={params} />
      </Suspense>
    </>
  );
}

async function EditProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getAdminProduct(slug);
  if (!item) notFound();
  return (
    <>
      <PageHeader title={item.product.name} subtitle={item.source === "built-in" ? "A built-in product. Your changes are saved on top and can be undone any time." : item.source === "edited" ? "A built-in product with your changes." : "Added in the dashboard."} />
      <ProductEditor
        key={`${slug}-${item.updatedAt ?? ""}`}
        init={{ product: item.product, status: item.status, isNew: false, source: item.source, canSave: dbConfigured(), saveNote: saveNote(), types: knownTypes() }}
      />
    </>
  );
}
