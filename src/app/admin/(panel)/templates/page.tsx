import { SectionPage } from "@/components/admin/SectionPage";
import { realCategories } from "@/data/categories";

export const metadata = { title: "Design templates" };

const names: Record<string, string> = { all: "All products", ...Object.fromEntries(realCategories.map((c) => [c.slug, c.name])) };

export default function TemplatesPage() {
  return (
    <SectionPage
      section="templates"
      title="Design templates"
      subtitle="Ready-made layouts customers can start from — collages, birthday frames, anniversary mugs."
      meta={() => (r) => ({ categoryName: names[String(r.data.category ?? "all")] })}
    />
  );
}
