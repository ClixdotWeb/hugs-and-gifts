"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { ExternalLink, LayoutDashboard, LogOut, Menu, Package, PlusCircle, X } from "lucide-react";
import { logout } from "@/app/admin/actions";
import { cn } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", Icon: Package },
  { href: "/admin/products/new", label: "Add product", Icon: PlusCircle },
] as const;

/** the dashboard frame: a navy sidebar (a drawer on phones) and the page beside it */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex h-full flex-col bg-brand-900 px-4 pb-5 pt-6 text-white">
      <Link href="/admin" className="mb-8 flex items-center gap-3 px-2" onClick={() => setOpen(false)}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-white font-heading text-base font-bold text-brand-900">H&amp;G</span>
        <span>
          <span className="block font-heading text-lg font-bold leading-tight">H&amp;G Studio</span>
          <span className="block text-xs text-white/60">Shop dashboard</span>
        </span>
      </Link>
      {/* the current page is read at runtime, so the links highlight inside Suspense */}
      <Suspense fallback={<NavLinks onPick={() => setOpen(false)} />}>
        <ActiveNavLinks onPick={() => setOpen(false)} />
      </Suspense>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white">
          <ExternalLink className="size-[18px]" aria-hidden="true" /> View store
        </Link>
        <form action={logout}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white">
            <LogOut className="size-[18px]" aria-hidden="true" /> Sign out
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">{nav}</aside>
      {/* phones: a top bar with a menu button */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl p-2 hover:bg-surface">
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <span className="font-heading text-lg font-bold text-brand-900">H&amp;G Studio</span>
        <Link href="/admin/products/new" aria-label="Add product" className="rounded-xl p-2 text-brand hover:bg-surface">
          <PlusCircle className="size-5" aria-hidden="true" />
        </Link>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-in">
            {nav}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-5 rounded-xl p-2 text-white/80 hover:bg-white/10">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <div className="min-w-0 px-4 pb-16 pt-6 sm:px-8 lg:px-10 lg:pt-8">{children}</div>
    </div>
  );
}

function ActiveNavLinks({ onPick }: { onPick: () => void }) {
  return <NavLinks onPick={onPick} path={usePathname()} />;
}

function NavLinks({ onPick, path = "" }: { onPick: () => void; path?: string }) {
  const active = (href: string) => (href === "/admin" ? path === "/admin" : href === "/admin/products" ? path.startsWith("/admin/products") && path !== "/admin/products/new" : path === href);
  return (
    <ul className="space-y-1">
      {NAV.map(({ href, label, Icon }) => (
        <li key={href}>
          <Link
            href={href}
            onClick={onPick}
            aria-current={active(href) ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors", active(href) ? "bg-white text-brand-900 shadow-soft" : "text-white/80 hover:bg-white/10 hover:text-white")}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** the title row at the top of each dashboard page */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-brand-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
