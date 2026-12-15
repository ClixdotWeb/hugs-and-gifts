import { SectionPage } from "@/components/admin/SectionPage";
import { listOrders } from "@/lib/admin/orders";
import { seedOnce } from "@/lib/admin/store";
import { DEFAULT_COUPONS } from "@/lib/store-config";

export const metadata = { title: "Coupons & offers" };

export default function CouponsPage() {
  return (
    <SectionPage
      section="coupons"
      title="Coupons & offers"
      subtitle="Discount codes for the cart. Changes apply in the store straight away."
      meta={async () => {
        // the coupons the store started with become editable here the first time
        await seedOnce("coupons", DEFAULT_COUPONS);
        const uses = new Map<string, number>();
        for (const o of await listOrders()) if (o.totals.couponCode && o.stage !== "Cancelled") uses.set(o.totals.couponCode, (uses.get(o.totals.couponCode) ?? 0) + 1);
        return (r) => ({ uses: uses.get(r.id) ?? 0 });
      }}
    />
  );
}
