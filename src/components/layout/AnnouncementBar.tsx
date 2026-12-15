"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { useStoreConfig } from "@/lib/store-config-client";
import { cn } from "@/lib/format";
import type { Banner } from "@/lib/shop-types";

const noop = () => () => {};
/** the first banner that's running today */
const current = (banners: Banner[]) => {
  const now = Date.now();
  return banners.find((x) => (!x.startsAt || new Date(x.startsAt).getTime() <= now) && (!x.endsAt || new Date(x.endsAt).getTime() + 864e5 > now));
};

const TONE = { blue: "bg-brand text-white", rose: "bg-[#F9E1E6] text-[#8A2340]", dark: "bg-brand-900 text-white" };

/** the banner set in the dashboard (Marketing → Banners & homepage), shown above the header */
export function AnnouncementBar() {
  const { config } = useStoreConfig();
  // shown only in the browser: banners depend on today's date and on the visitor closing them
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [closedNow, setClosed] = useState<string>();
  if (!config || !mounted) return null;
  const closed = closedNow ?? sessionStorage.getItem("hg-banner-closed");
  const b = current(config.banners);
  if (!b || closed === b.text) return null;
  return (
    <div className={cn("relative z-50 px-10 py-2 text-center text-sm font-semibold", TONE[b.tone] ?? TONE.blue)}>
      <span>{b.text}</span>
      {b.link && (
        <Link href={b.link} className="ml-2 underline underline-offset-2 hover:no-underline">
          {b.linkLabel || "Shop now"}
        </Link>
      )}
      <button
        type="button"
        aria-label="Close announcement"
        onClick={() => {
          sessionStorage.setItem("hg-banner-closed", b.text);
          setClosed(b.text);
        }}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 opacity-80 hover:opacity-100"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
