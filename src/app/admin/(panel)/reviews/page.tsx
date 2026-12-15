import { SectionPage } from "@/components/admin/SectionPage";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata = { title: "Reviews" };

export default function ReviewsPage() {
  return (
    <SectionPage
      section="reviews"
      title="Reviews"
      subtitle="Add what customers say about their gifts. Published reviews show at the top of the product's page."
      withProducts
      meta={async () => {
        const names = new Map((await listAdminProducts()).items.map((i) => [i.product.slug, i.product.name]));
        return (r) => ({ productName: names.get(String(r.data.productSlug)) ?? String(r.data.productSlug) });
      }}
    />
  );
}
