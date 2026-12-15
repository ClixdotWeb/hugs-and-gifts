import { SectionPage } from "@/components/admin/SectionPage";

export const metadata = { title: "Banners & homepage" };

export default function BannersPage() {
  return (
    <SectionPage
      section="banners"
      title="Banners & homepage"
      subtitle="The announcement strip at the top of every store page. The first active banner within its dates is shown."
    />
  );
}
