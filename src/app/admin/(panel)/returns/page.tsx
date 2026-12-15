import { SectionPage } from "@/components/admin/SectionPage";

export const metadata = { title: "Returns & reprints" };

export default function ReturnsPage() {
  return (
    <SectionPage
      section="returns"
      title="Returns & reprints"
      subtitle="Damaged parcels, misprints and refunds. Requests customers make on their account page arrive here."
      addLabel="Log a case"
      meta={() => (r) => ({ opened: r.created_at })}
    />
  );
}
