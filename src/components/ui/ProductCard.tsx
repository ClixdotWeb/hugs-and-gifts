import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/data/types";
import { fromMrp, fromPrice } from "@/data/products";
import { cn, formatINR } from "@/lib/format";

/**
 * Product tile: photo on a soft neutral square with one small badge, then a one-line name and the price.
 * Every card is the same height, so rows line up.
 * variant "tile" (Popular Products) shows image + name only.
 */
export function ProductCard({
  product,
  variant = "full",
  priority = false,
  className,
  label,
  href,
  image,
}: {
  product: Product;
  /** shorter display name, e.g. "Photo Albums" in the Popular Products row */
  label?: string;
  /** link somewhere other than the product page (e.g. a collection landing page) */
  href?: string;
  /** a different photo for this card */
  image?: string;
  variant?: "full" | "tile";
  priority?: boolean;
  className?: string;
}) {
  const price = fromPrice(product);
  const mrp = fromMrp(product);
  const off = mrp ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const multi = product.sizes.length > 1;

  // pack/set size is a product-page detail; keep card titles short (e.g. "Classic Photo Prints")
  const title = label ?? product.name.replace(/\s*\((?:pack|set) of \d+\)\s*$/i, "");

  return (
    <Link href={href ?? `/product/${product.slug}`} className={cn("group flex flex-col", className)} aria-label={`${product.name}, ${multi ? "from " : ""}${formatINR(price)}`}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#f6f1ee]">
        <Image
          src={image ?? product.images[0]}
          alt=""
          fill
          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 260px"
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {variant === "full" && (off > 0 || product.newIn) && (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-brand-900 px-2 py-1 text-[11px] font-semibold leading-none text-white">
            {off > 0 ? `${off}% off` : "New"}
          </span>
        )}
      </div>

      <h3 className="mt-3 truncate font-sans text-[14px] font-medium leading-snug tracking-normal text-ink group-hover:text-brand sm:text-[15px]" title={product.name}>
        {title}
      </h3>
      {variant === "full" && (
        <p className="mt-0.5 flex items-baseline gap-1.5 text-[14px] tabular-nums sm:text-[15px]" aria-hidden="true">
          {multi && <span className="text-xs text-muted">From</span>}
          <span className="font-bold text-ink">{formatINR(price)}</span>
          {mrp && <span className="text-[13px] text-muted line-through">{formatINR(mrp)}</span>}
        </p>
      )}
    </Link>
  );
}
