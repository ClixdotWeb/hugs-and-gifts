import { SectionPage } from "@/components/admin/SectionPage";
import { realCategories } from "@/data/categories";

export const metadata = { title: "Gift wrap & add-ons" };

const names: Record<string, string> = { all: "All products", ...Object.fromEntries(realCategories.map((c) => [c.slug, c.name])) };

export default function AddOnsPage() {
  return (
    <SectionPage
      section="addons"
      title="Gift wrap & add-ons"
      subtitle="Extras that make it a gift: wrapping, greeting cards, gift boxes, chocolates."
      meta={() => (r) => ({ appliesToName: names[String(r.data.appliesTo ?? "all")] })}
    />
  );
}
