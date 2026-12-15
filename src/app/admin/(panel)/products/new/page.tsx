import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Box } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { MODEL_CHOICES } from "@/data/product-profiles";
import { productForModel } from "@/data/start-from";
import { dbConfigured } from "@/lib/admin/db";
import { blankProduct, knownTypes, saveNote } from "@/lib/admin/editor-init";

export const metadata = { title: "Add product" };

export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft className="size-4" aria-hidden="true" /> Products
      </Link>
      <PageHeader title="Add a product" subtitle="Three steps are required: name, photos and prices. The rest is optional — publish when the checklist on the right is green." />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
        <NewProduct searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewProduct({ searchParams }: Pick<PageProps<"/admin/products/new">, "searchParams">) {
  const sp = await searchParams;
  const canSave = dbConfigured();
  // opened from the 3D models page ("Create a product with this model"): start set up for that model
  const key = typeof sp.model === "string" ? sp.model : undefined;
  const choice = key ? MODEL_CHOICES.find((m) => `${m.id}|${m.look ?? ""}` === key || m.id === key) : undefined;
  const product = choice ? productForModel(blankProduct(), `${choice.id}|${choice.look ?? ""}`) : blankProduct();
  return (
    <>
      {choice && (
        <p className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-ink ring-1 ring-brand-200">
          <Box className="size-4 text-brand" aria-hidden="true" />
          Set up for the <b>{choice.label}</b> 3D model: kind of product, category, photo layout and sizes are filled in. Add a name, photos and your prices.
        </p>
      )}
      <ProductEditor key={key ?? "blank"} init={{ product, status: "draft", isNew: true, source: "new", canSave, saveNote: saveNote(), types: knownTypes() }} />
    </>
  );
}
