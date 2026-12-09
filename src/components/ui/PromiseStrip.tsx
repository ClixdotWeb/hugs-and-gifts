import { BadgeCheck, RotateCcw, Truck } from "lucide-react";
import { brand } from "@/config/brand";

/** promise cards + our numbers, shown at the foot of category pages (as the reference store does) */
export function PromiseStrip() {
  const cards = [
    { Icon: Truck, title: "Free shipping", text: `On every order over ₹${brand.freeShippingThreshold}, all over India.` },
    { Icon: RotateCcw, title: "30-day easy returns", text: "Not happy? We reprint or refund, no questions asked." },
    { Icon: BadgeCheck, title: "Quality checked", text: "Every piece is checked by hand before it's packed." },
  ];
  const stats = brand.stats.slice(0, 3);
  return (
    <section aria-label="Our promise" className="container-x mt-10 sm:mt-14">
      <ul className="grid grid-cols-1 grid-gap sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ Icon, title, text }) => (
          <li key={title} className="card card-pad">
            <Icon className="size-7 text-brand" aria-hidden="true" />
            <p className="mt-3 font-heading text-lg font-bold text-brand-900">{title}</p>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
        <li className="card card-pad bg-brand-900 text-white ring-brand-900">
          <ul className="space-y-2">
            {stats.map((s) => (
              <li key={s.label} className="flex items-baseline justify-between gap-3">
                <span className="font-heading text-xl font-bold tabular-nums">
                  {s.value.toLocaleString("en-IN")}
                  {s.suffix}
                </span>
                <span className="text-xs text-white/70">{s.label}</span>
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </section>
  );
}
