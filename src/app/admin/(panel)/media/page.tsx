import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { MediaLibrary, type MediaItem } from "@/components/admin/MediaLibrary";
import { Loading } from "@/components/admin/ui";
import manifest from "@/data/cloudinary-images.json";
import { listAdminProducts } from "@/lib/admin/products";
import { listRecords } from "@/lib/admin/store";

export const metadata = { title: "Media library" };

export default function MediaPage() {
  return (
    <>
      <PageHeader title="Media library" subtitle="Every picture the shop uses. Upload new ones and copy a link to use anywhere." />
      <Suspense fallback={<Loading />}>
        <Media />
      </Suspense>
    </>
  );
}

async function Media() {
  await connection();
  const [uploads, { items }] = await Promise.all([listRecords<{ url: string; name: string }>("media"), listAdminProducts()]);
  const seen = new Set<string>();
  const products: MediaItem[] = [];
  for (const i of items)
    i.product.images.forEach((url, n) => {
      if (seen.has(url)) return;
      seen.add(url);
      products.push({ url, name: `${i.product.name}${n ? ` (${n + 1})` : ""}`, source: "Products" });
    });
  const site: MediaItem[] = Object.keys((manifest as { v: Record<string, number> }).v)
    .filter((p) => /\.(webp|jpe?g|png|avif)$/i.test(p) && !seen.has(p))
    .map((p) => ({ url: p, name: p.replace(/^\//, ""), source: "Site" }));
  return <MediaLibrary items={[...uploads.map((u) => ({ id: u.id, url: u.data.url, name: u.data.name, source: "Uploads" as const })), ...products, ...site]} />;
}
