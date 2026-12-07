import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export function StaticPage({ title, intro, updated, children }: { title: string; intro?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="container-x max-w-3xl pb-12">
      <Breadcrumbs items={[{ name: title }]} />
      <h1 className="text-2xl sm:text-[32px] lg:text-4xl">{title}</h1>
      {intro && <p className="mt-2 text-lg text-muted">{intro}</p>}
      {updated && <p className="mt-1 text-xs text-muted">Last updated: {updated}</p>}
      <div className="prose-page mt-6">{children}</div>
    </div>
  );
}
