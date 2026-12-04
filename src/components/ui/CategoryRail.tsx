import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/data/types";
import { Carousel } from "./Carousel";
import { ProductCard } from "./ProductCard";

/**
 * One reusable homepage section: heading + "View all" + carousel (or grid) of product cards.
 */
export function CategoryRail({
  title,
  subtitle,
  eyebrow,
  href,
  products,
  layout = "carousel",
  variant = "full",
  id,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  href: string;
  products: Product[];
  layout?: "carousel" | "grid";
  variant?: "full" | "tile";
  id?: string;
}) {
  if (!products.length) return null;
  const headingId = `${id ?? href.replace(/\W+/g, "-")}-heading`;
  return (
    <section aria-labelledby={headingId} className="container-x section-y">
      {/* "View all" sits on the heading's line (centred with it); the subtitle runs full width below */}
      <div className="section-head">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <div className="flex items-center justify-between gap-4">
          <h2 id={headingId} className="section-title min-w-0">
            {title}
          </h2>
          <Link href={href} className="btn-primary h-10 shrink-0 px-4 text-[13px] sm:h-11 sm:px-5 sm:text-sm">
            View all <span className="sr-only">{title}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {subtitle && <p className="mt-2 max-w-2xl text-[15px] text-muted">{subtitle}</p>}
      </div>
      {layout === "carousel" ? (
        <Carousel label={title}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} variant={variant} />
          ))}
        </Carousel>
      ) : (
        <div className="grid grid-cols-2 grid-gap sm:grid-cols-3 lg:grid-cols-5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} variant={variant} />
          ))}
        </div>
      )}
    </section>
  );
}
