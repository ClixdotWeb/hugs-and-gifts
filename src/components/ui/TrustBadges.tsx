import { Award, RotateCcw, Truck } from "lucide-react";
import { cn } from "@/lib/format";

const defaultItems = [
  { icon: Award, title: "Premium quality", text: "Lab-grade printing on materials we'd use at home." },
  { icon: Truck, title: "Free, fast delivery", text: "Free shipping on orders over ₹499, across India." },
  { icon: RotateCcw, title: "30-day returns", text: "Not happy? We'll reprint or refund — no fuss." },
];

export function TrustBadges({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <ul className={cn("grid gap-3", compact ? "grid-cols-3" : "sm:grid-cols-3 sm:gap-6", className)}>
      {defaultItems.map(({ icon: Icon, title, text }) => (
        <li key={title} className={cn("flex items-center gap-3", compact && "flex-col gap-1 text-center")}>
          <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand", compact ? "size-10" : "size-12")}>
            <Icon className={compact ? "size-5" : "size-6"} aria-hidden="true" />
          </span>
          <span>
            <span className={cn("block font-semibold text-ink", compact ? "text-xs" : "text-sm")}>{title}</span>
            {!compact && <span className="block text-sm text-muted">{text}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
