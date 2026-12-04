import { cn } from "@/lib/format";

type Tone = "sale" | "new" | "brand" | "neutral" | "success" | "warning";

const tones: Record<Tone, string> = {
  sale: "bg-sale text-white",
  new: "bg-accent text-ink",
  brand: "bg-white text-brand ring-1 ring-brand-200",
  neutral: "bg-white/90 text-ink ring-1 ring-line",
  success: "bg-brand-50 text-success ring-1 ring-brand-200",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase leading-none tracking-wide shadow-sm", tones[tone], className)}>
      {children}
    </span>
  );
}
