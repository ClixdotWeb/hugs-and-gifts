import Image from "next/image";
import type { DetailRow } from "@/data/product-details";
import { RevealRow } from "./RevealRow";

/**
 * "Product details": alternating rows of photo + explanation. Each row animates in as it scrolls
 * into view: the photo slides in from its side and settles from a slight zoom, the text follows
 * from the other side (styles in globals.css under .detail-row).
 */
export function ProductDetailRows({ rows, images, name, headingId = "product-details-heading", title = "Product details" }: { rows: DetailRow[]; images: string[]; name: string; headingId?: string; title?: string }) {
  return (
    <section aria-labelledby={headingId} className="section-y">
      <h2 id={headingId} className="section-title section-head text-center">{title}</h2>
      <ul className="space-y-4 overflow-x-clip sm:space-y-6">
        {rows.map((r, i) => (
          <RevealRow key={r.title} className={`grid items-stretch overflow-hidden rounded-2xl ring-1 ring-brand-200 md:gap-6 md:overflow-visible md:rounded-none md:ring-0 md:grid-cols-2 ${i % 2 ? "detail-row--flip" : ""}`}>
            <div className={`detail-photo group relative aspect-[16/9] overflow-hidden bg-surface md:rounded-3xl md:aspect-auto md:min-h-[320px] ${i % 2 ? "md:order-2" : ""}`}>
              <Image src={images[i % images.length]} alt={`${name}: ${r.title}`} fill sizes="(max-width: 768px) 100vw, 50vw" className="detail-img object-cover" />
            </div>
            <div className="detail-text flex flex-col justify-center bg-brand-50 p-4 sm:p-6 md:rounded-3xl md:p-10 md:ring-1 md:ring-brand-200">
              <p className="eyebrow">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-1 font-heading text-lg font-bold text-brand-900 sm:mt-2 sm:text-2xl">{r.title}</h3>
              <span className="detail-bar mt-2 block sm:mt-3 h-1 w-12 rounded-full bg-brand" aria-hidden="true" />
              <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">{r.text}</p>
            </div>
          </RevealRow>
        ))}
      </ul>
    </section>
  );
}
