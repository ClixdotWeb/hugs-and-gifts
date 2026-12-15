import { SectionPage } from "@/components/admin/SectionPage";
import { listOrders } from "@/lib/admin/orders";

export const metadata = { title: "Proof approvals" };

export default function ProofsPage() {
  return (
    <SectionPage
      section="proofs"
      title="Proof approvals"
      subtitle="Upload a preview of a customer's design and send them the link. They approve it or ask for changes — the answer shows here."
      addLabel="New proof"
      meta={async () => {
        const phones = new Map((await listOrders()).map((o) => [o.id, o.phone]));
        return (r) => ({ link: `/proof/${r.id}`, phone: phones.get(String(r.data.orderId)) });
      }}
    />
  );
}
