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
    <section aria-label="Our promise" className="container-x mt-8 sm:mt-14">
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        {cards.map(({ Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-3.5 sm:block sm:card sm:card-pad">
            <Icon className="mt-0.5 size-5 shrink-0 text-brand sm:mt-0 sm:size-7" aria-hidden="true" />
            <span className="block">
              <p className="font-heading text-base font-bold text-brand-900 sm:mt-3 sm:text-lg">{title}</p>
              <p className="mt-0.5 text-[13px] text-muted sm:mt-1 sm:text-sm">{text}</p>
            </span>
          </li>
        ))}
        <li className="rounded-2xl bg-brand-900 p-3.5 text-white sm:card sm:card-pad sm:bg-brand-900 sm:ring-brand-900">
          <ul className="space-y-2">
            {stats.map((s) => (
              <li key={s.label} className="flex items-baseline justify-between gap-3">
                <span className="font-heading text-lg font-bold tabular-nums sm:text-xl">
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
