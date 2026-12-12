import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { dbConfigured } from "@/lib/admin/db";
import { blankProduct, knownTypes, saveNote } from "@/lib/admin/editor-init";

export const metadata = { title: "Add product" };

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft className="size-4" aria-hidden="true" /> Products
      </Link>
      <PageHeader title="Add a product" subtitle="Fill in the details, switch on 3D if you like, then publish." />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
        <NewProduct />
      </Suspense>
    </>
  );
}

async function NewProduct() {
  const canSave = dbConfigured();
  return <ProductEditor init={{ product: blankProduct(), status: "draft", isNew: true, source: "new", canSave, saveNote: saveNote(), types: knownTypes() }} />;
}
