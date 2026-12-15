import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Hugs and Gifts Dashboard" },
  robots: { index: false, follow: false },
};

/** the dashboard: a full screen of its own (the store's header and footer are hidden, see StoreChrome) */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div data-admin-root className="min-h-dvh bg-[#F4F8FC] text-ink">
      {children}
    </div>
  );
}
