import { ChevronDown } from "lucide-react";

/** Accessible accordion using native <details>/<summary> — keyboard friendly, no JS. */
export function Accordion({
  items,
  className = "",
}: {
  items: { id?: string; q: string; a: React.ReactNode }[];
  className?: string;
}) {
  return (
    <div className={`divide-y divide-line rounded-2xl border border-line bg-white ${className}`}>
      {items.map((item, i) => (
        <details key={i} id={item.id} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold text-ink sm:py-4 sm:text-base [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="px-4 pb-4 text-sm leading-relaxed text-muted">{item.a}</div>
        </details>
      ))}
    </div>
  );
}
