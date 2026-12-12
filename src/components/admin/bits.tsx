import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/format";

export function Thumb({ src, className }: { src?: string; className?: string }) {
  return src ? (
    <Image src={src} alt="" width={96} height={96} className={cn("size-12 shrink-0 rounded-xl object-cover ring-1 ring-line", className)} />
  ) : (
    <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl bg-surface text-muted ring-1 ring-line", className)}>
      <ImageOff className="size-5" aria-hidden="true" />
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status === "published" ? ["Live", "bg-[#E7F6F1] text-[#11795C]"] : status === "draft" ? ["Draft", "bg-amber-50 text-amber-700"] : ["Hidden", "bg-surface text-muted"];
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${s[1]}`}>{s[0]}</span>;
}
