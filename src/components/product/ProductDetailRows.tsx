import Image from "next/image";
import type { DetailRow } from "@/data/product-details";

/**
 * "Product details": alternating rows of a large photo and a soft blue card with a heading and a
 * short explanation (stacked on phones).
 */
export function ProductDetailRows({ rows, images, name, headingId = "product-details-heading", title = "Product details" }: { rows: DetailRow[]; images: string[]; name: string; headingId?: string; title?: string }) {
  return (
    <section aria-labelledby={headingId} className="section-y">
      <h2 id={headingId} className="section-title section-head text-center">
        {title}
      </h2>
      <ul className="space-y-5 sm:space-y-6">
        {rows.map((r, i) => (
          <li key={r.title} className="grid items-stretch gap-4 sm:gap-6 md:grid-cols-2">
            <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl bg-surface md:aspect-auto md:min-h-[320px] ${i % 2 ? "md:order-2" : ""}`}>
              <Image src={images[i % images.length]} alt={`${name}: ${r.title}`} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center rounded-3xl bg-brand-50 p-6 ring-1 ring-brand-200 sm:p-10">
              <p className="eyebrow">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-2 font-heading text-xl font-bold text-brand-900 sm:text-2xl">{r.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted sm:text-base">{r.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
