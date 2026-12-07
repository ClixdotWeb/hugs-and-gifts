"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, LogOut, MapPin, Package, RotateCcw, Truck, UserRound } from "lucide-react";
import { logout, useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";
import { useHydrated } from "@/lib/persisted-store";

const nav = [
  { href: "/account", label: "My Account", icon: UserRound },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/track-order", label: "Track Order", icon: Truck },
  { href: "/account/returns", label: "Return Order", icon: RotateCcw },
  { href: "/account/credits", label: "Your Credits", icon: Coins },
  { href: "/account/addresses", label: "Saved Addresses", icon: MapPin },
];

/** Account layout with side navigation and a login guard. */
export function AccountShell({ title, children, requireAuth = true }: { title: string; children: React.ReactNode; requireAuth?: boolean }) {
  const hydrated = useHydrated();
  const { user } = useAuth();
  const pathname = usePathname();

  let body: React.ReactNode = children;
  if (!hydrated) body = <div className="h-48 animate-pulse rounded-2xl bg-surface" aria-busy="true" />;
  else if (requireAuth && !user)
    body = (
      <div className="card p-8 text-center">
        <p className="text-lg font-bold">Please log in to continue</p>
        <p className="mt-1 text-sm text-muted">Use your mobile number — we&apos;ll send a one-time code.</p>
        <Link href={`/account/login?next=${encodeURIComponent(pathname)}`} className="btn-primary mt-4">
          Log in / Register
        </Link>
      </div>
    );

  return (
    <div className="container-x py-6">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {nav.map(({ href, label, icon: Icon }) => (
              <li key={href} className="shrink-0">
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium lg:rounded-xl lg:border-0",
                    pathname === href ? "border-brand bg-brand-50 text-brand" : "border-line hover:bg-surface",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              </li>
            ))}
            {hydrated && user && (
              <li className="shrink-0">
                <button type="button" onClick={logout} className="flex items-center gap-2 rounded-full border border-line px-3 py-2 text-sm font-medium text-sale lg:rounded-xl lg:border-0 hover:bg-surface">
                  <LogOut className="size-4" aria-hidden="true" /> Log out
                </button>
              </li>
            )}
          </ul>
        </nav>
        <div>
          <h1 className="mb-4 text-2xl sm:text-3xl">{title}</h1>
          {body}
        </div>
      </div>
    </div>
  );
}
