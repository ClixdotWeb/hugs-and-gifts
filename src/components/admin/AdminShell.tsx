"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Box,
  Building2,
  CalendarHeart,
  ChartColumn,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  ExternalLink,
  Gift,
  HardDrive,
  Images,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquareHeart,
  Package,
  Palette,
  PlusCircle,
  Printer,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Tags,
  Ticket,
  Truck,
  Type,
  Users,
  WandSparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/admin/actions";
import { cn } from "@/lib/format";

type NavItem = { label: string; Icon: LucideIcon; href?: string; hint?: string };
type NavGroup = { title?: string; items: NavItem[] };

/**
 * The dashboard menu, grouped like the work: sales, catalogue, customers, marketing, insights,
 * settings. An item without an `href` shows a "Soon" badge.
 */
const NAV: NavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", Icon: LayoutDashboard }] },
  {
    title: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", Icon: ShoppingBag, hint: "Every order, its status and payment" },
      { href: "/admin/personalisation", label: "Personalisation queue", Icon: WandSparkles, hint: "Customer photos and text to check before printing" },
      { href: "/admin/proofs", label: "Proof approvals", Icon: MessageSquareHeart, hint: "Design previews sent to customers to approve" },
      { href: "/admin/production", label: "Production", Icon: Printer, hint: "Print, press and pack — what's being made today" },
      { href: "/admin/dispatch", label: "Dispatch", Icon: Truck, hint: "Shipping labels, couriers and tracking" },
      { href: "/admin/returns", label: "Returns & reprints", Icon: RotateCcw, hint: "Damaged items, misprints and refunds" },
      { href: "/admin/bulk-orders", label: "Bulk & corporate", Icon: Building2, hint: "Quotes for company and event gifting" },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", Icon: Package },
      { href: "/admin/products/new", label: "Add product", Icon: PlusCircle },
      { href: "/admin/3d-models", label: "3D models", Icon: Box },
      { href: "/admin/categories", label: "Categories", Icon: Tags, hint: "Mugs, frames, cases and more" },
      { href: "/admin/collections", label: "Collections", Icon: Layers, hint: "Curated sets like New In and Best sellers" },
      { href: "/admin/occasions", label: "Occasions", Icon: CalendarHeart, hint: "Birthdays, anniversaries, Valentine's, Diwali…" },
      { href: "/admin/templates", label: "Design templates", Icon: Palette, hint: "Ready-made layouts customers start from" },
      { href: "/admin/fonts-clipart", label: "Fonts & clipart", Icon: Type, hint: "Text styles and stickers customers can add" },
      { href: "/admin/add-ons", label: "Gift wrap & add-ons", Icon: Gift, hint: "Wrapping, greeting cards and gift boxes" },
      { href: "/admin/media", label: "Media library", Icon: Images, hint: "All product and site photos" },
    ],
  },
  {
    title: "Customers",
    items: [
      { href: "/admin/customers", label: "Customers", Icon: Users, hint: "Accounts, order history and saved designs" },
      { href: "/admin/reviews", label: "Reviews", Icon: Star, hint: "Approve and reply to product reviews" },
    ],
  },
  {
    title: "Marketing",
    items: [
      { href: "/admin/coupons", label: "Coupons & offers", Icon: Ticket, hint: "Discount codes and sales" },
      { href: "/admin/gift-cards", label: "Gift cards", Icon: Gift, hint: "Sell and track gift cards" },
      { href: "/admin/banners", label: "Banners & homepage", Icon: Megaphone, hint: "What shows at the top of the store" },
      { href: "/admin/newsletter", label: "Newsletter", Icon: Mail, hint: "Subscribers from the 10% off sign-up" },
    ],
  },
  {
    title: "Insights",
    items: [{ href: "/admin/reports", label: "Reports", Icon: ChartColumn, hint: "Sales, best sellers and busy seasons" }],
  },
  {
    title: "Settings",
    items: [
      { href: "/admin/settings/store", label: "Store settings", Icon: Settings, hint: "Store name, contact details and policies" },
      { href: "/admin/settings/shipping", label: "Shipping & delivery", Icon: Truck, hint: "Delivery zones, charges and dispatch times" },
      { href: "/admin/settings/payments", label: "Payments", Icon: CreditCard, hint: "Payment methods and COD" },
      { href: "/admin/settings/database", label: "Database", Icon: HardDrive },
    ],
  },
];

const COLLAPSE_KEY = "hg-admin-sidebar-collapsed";

/** the dashboard frame: a navy sidebar (collapsible on desktop, a drawer on phones) and the page beside it */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // remember the desktop sidebar's width between visits (read after mount to keep hydration stable)
  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      return !c;
    });

  const nav = (mini: boolean, onPick: () => void, showToggle: boolean) => (
    <nav className="flex h-full flex-col bg-brand-900 pb-4 pt-5 text-white">
      <div className={cn("mb-5 flex items-center gap-2 px-4", mini && "flex-col px-2")}>
        {/* the store's own logo (without the ™), in white for the navy sidebar */}
        <Link href="/admin" className="flex min-w-0 flex-col items-start" onClick={onPick} title="Hugs and Gifts · Shop dashboard">
          {mini ? (
            <Image src="/brand/mark-white.png" alt="Hugs and Gifts" width={900} height={264} className="h-5 w-auto" priority />
          ) : (
            <>
              <Image src="/brand/logo-no-tm-white.png" alt="Hugs and Gifts" width={1100} height={449} className="h-12 w-auto" priority />
              <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">Shop dashboard</span>
            </>
          )}
        </Link>
        {showToggle && (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={mini ? "Expand menu" : "Collapse menu"}
            title={mini ? "Expand menu" : "Collapse menu"}
            className={cn("rounded-full p-1.5 text-white/70 ring-1 ring-white/20 hover:bg-white/10 hover:text-white", !mini && "ml-auto")}
          >
            {mini ? <ChevronsRight className="size-4" aria-hidden="true" /> : <ChevronsLeft className="size-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      <div className="mx-4 mb-3 h-px bg-white/10" />
      {/* the current page is read at runtime, so the links highlight inside Suspense */}
      <div className="admin-nav-scroll min-h-0 flex-1 overflow-y-auto px-3">
        <Suspense fallback={<NavLinks mini={mini} onPick={onPick} />}>
          <ActiveNavLinks mini={mini} onPick={onPick} />
        </Suspense>
      </div>
      <div className="mx-3 mt-3 space-y-1 border-t border-white/10 pt-3">
        <Link
          href="/"
          target="_blank"
          title="View store"
          className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white", mini && "justify-center px-0")}
        >
          <ExternalLink className="size-[18px] shrink-0" aria-hidden="true" /> {!mini && "View store"}
        </Link>
        <form action={logout}>
          <button
            type="submit"
            title="Sign out"
            className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-white/80 hover:bg-white/10 hover:text-white", mini && "justify-center px-0")}
          >
            <LogOut className="size-[18px] shrink-0" aria-hidden="true" /> {!mini && "Sign out"}
          </button>
        </form>
      </div>
    </nav>
  );

  return (
    <div className={cn("min-h-dvh lg:grid lg:transition-[grid-template-columns] lg:duration-200", collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[272px_1fr]")}>
      <aside className="sticky top-0 hidden h-dvh lg:block">{nav(collapsed, () => {}, true)}</aside>
      {/* phones: a top bar with a menu button */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl p-2 hover:bg-surface">
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <Link href="/admin" aria-label="Hugs and Gifts dashboard">
          <Image src="/brand/logo-no-tm.png" alt="Hugs and Gifts" width={1100} height={449} className="h-8 w-auto" priority />
        </Link>
        <Link href="/admin/products/new" aria-label="Add product" className="rounded-xl p-2 text-brand hover:bg-surface">
          <PlusCircle className="size-5" aria-hidden="true" />
        </Link>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-in">
            {nav(false, () => setOpen(false), false)}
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

function ActiveNavLinks(props: { mini: boolean; onPick: () => void }) {
  return <NavLinks {...props} path={usePathname()} />;
}

function NavLinks({ mini, onPick, path = "" }: { mini: boolean; onPick: () => void; path?: string }) {
  const active = (href: string) =>
    href === "/admin" ? path === "/admin" : href === "/admin/products" ? path.startsWith("/admin/products") && path !== "/admin/products/new" : path === href || path.startsWith(`${href}/`);
  return (
    <div className="space-y-4 pb-2">
      {NAV.map((group, gi) => (
        <div key={group.title ?? gi}>
          {group.title &&
            (mini ? (
              <div className="mx-2 mb-2 h-px bg-white/10" aria-hidden="true" />
            ) : (
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{group.title}</p>
            ))}
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, Icon, hint }) => {
              const row = cn("flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] font-semibold transition-colors", mini && "justify-center px-0 py-2.5");
              if (!href)
                return (
                  <li key={label}>
                    <span aria-disabled="true" title={`${label} — coming soon${hint ? `: ${hint}` : ""}`} className={cn(row, "cursor-default text-white/45")}>
                      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                      {!mini && (
                        <>
                          <span className="truncate">{label}</span>
                          <span className="ml-auto shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/55">Soon</span>
                        </>
                      )}
                    </span>
                  </li>
                );
              const on = active(href);
              return (
                <li key={label}>
                  <Link
                    href={href}
                    onClick={onPick}
                    title={mini ? label : undefined}
                    aria-current={on ? "page" : undefined}
                    className={cn(row, on ? "bg-white text-brand-900 shadow-soft" : "text-white/85 hover:bg-white/10 hover:text-white")}
                  >
                    <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                    {!mini && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** the title row at the top of each dashboard page */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
        <div>
          <h1 className="font-heading text-2xl font-bold text-brand-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </>
  );
}
