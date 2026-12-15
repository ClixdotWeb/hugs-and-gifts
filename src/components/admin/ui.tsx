/** Small building blocks shared by the dashboard pages (server- and client-safe, no hooks). */
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";
import type { Stage } from "@/lib/shop-types";

export type Tone = "green" | "amber" | "red" | "blue" | "slate" | "purple" | "teal";

export const TONE_CLASS: Record<Tone, string> = {
  green: "bg-[#E7F6F1] text-[#11795C]",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-red-700",
  blue: "bg-brand-50 text-brand",
  slate: "bg-surface text-muted",
  purple: "bg-violet-50 text-violet-700",
  teal: "bg-cyan-50 text-cyan-800",
};

export function Pill({ tone = "slate", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", TONE_CLASS[tone], className)}>{children}</span>;
}

export const STAGE_TONE: Record<Stage, Tone> = {
  New: "blue",
  "Checking photos": "amber",
  "Awaiting proof": "purple",
  Printing: "teal",
  "Quality check": "teal",
  Packed: "blue",
  Shipped: "green",
  Delivered: "green",
  Cancelled: "red",
};

export const StagePill = ({ stage }: { stage: Stage }) => <Pill tone={STAGE_TONE[stage]}>{stage}</Pill>;

export function Panel({ title, subtitle, actions, children, className }: { title?: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-heading text-lg font-bold text-brand-900">{title}</h2>}
            {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ Icon, title, text, action }: { Icon: LucideIcon; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-4 font-heading text-lg font-bold text-brand-900">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatTile({ Icon, label, value, note, tone = "blue", href }: { Icon: LucideIcon; label: string; value: React.ReactNode; note?: string; tone?: Tone; href?: string }) {
  const body = (
    <>
      <span className={cn("flex size-11 items-center justify-center rounded-2xl", TONE_CLASS[tone])}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 font-heading text-3xl font-bold tabular-nums text-brand-900">{value}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink">{label}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </>
  );
  return <li className="rounded-3xl bg-white p-5 ring-1 ring-line">{href ? <Link href={href} className="block">{body}</Link> : body}</li>;
}

export const Loading = ({ h = "h-96" }: { h?: string }) => <div className={cn("animate-pulse rounded-3xl bg-white", h)} />;

export const fmtDate = (iso?: string, withTime = false) =>
  iso ? new Date(iso).toLocaleString("en-IN", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }) : "—";

/** wa.me link to a customer's phone (Indian numbers) */
export const customerWhatsApp = (phone: string, text: string) => {
  const digits = phone.replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;
};
