import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { ModelLab, type LabModel } from "@/components/admin/ModelLab";
import { Loading } from "@/components/admin/ui";
import type { ProductModel } from "@/components/editor/Viewer3D";
import { modelReference } from "@/data/model-reference";
import { MODEL_CHOICES, profileFor } from "@/data/product-profiles";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata = { title: "3D models" };

export default function ModelsPage() {
  return (
    <>
      <PageHeader title="3D models" subtitle="Every 3D model the shop can show, with sample photos. Turn them with your mouse to check them before using one on a product." />
      <Suspense fallback={<Loading />}>
        <Lab />
      </Suspense>
    </>
  );
}

async function Lab() {
  await connection();
  const { items } = await listAdminProducts();
  const models: LabModel[] = MODEL_CHOICES.map((c) => {
    const key = `${c.id}|${c.look ?? ""}`;
    const users = items.filter((i) => {
      const pr = profileFor(i.product);
      return pr.views.includes("3d") && pr.model3d === c.id && (!c.look || !pr.look || pr.look === c.look);
    });
    // the size, photo layout and sample text of a real product with this model
    const ref = modelReference(c.id, c.look) ?? { w: 6, h: 6 };
    const finish = c.id === "acrylic" || c.id === "canvas" ? c.id : undefined;
    return {
      key,
      label: c.label,
      model: finish ? undefined : (c.id as ProductModel),
      finish,
      variant: c.look,
      w: ref.w,
      h: ref.h,
      slots: ref.slots,
      template: ref.template,
      phone: ref.phone,
      products: users.map((u) => ({ slug: u.product.slug, name: u.product.name })),
    };
  });
  return <ModelLab models={models} />;
}
