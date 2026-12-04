import { whatsappLink } from "@/config/brand";
import { cn } from "@/lib/format";
import { WhatsAppIcon } from "./BrandIcons";

export function WhatsAppButton({
  message,
  label = "Chat on WhatsApp",
  className,
  variant = "solid",
}: {
  message: string;
  label?: string;
  className?: string;
  variant?: "solid" | "outline" | "floating";
}) {
  if (variant === "floating") {
    return (
      <a
        href={whatsappLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${label} (opens WhatsApp)`}
        className={cn("fixed bottom-4 right-4 z-40 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-lg hover:bg-brand-700", className)}
      >
        <WhatsAppIcon className="size-7" />
      </a>
    );
  }
  return (
    <a
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "btn",
        variant === "outline" ? "bg-white text-brand ring-1 ring-brand-300 hover:bg-brand-50" : "bg-brand text-white shadow-soft hover:bg-brand-700",
        className,
      )}
    >
      <WhatsAppIcon className="size-5" />
      {label}
      <span className="sr-only">(opens WhatsApp)</span>
    </a>
  );
}
