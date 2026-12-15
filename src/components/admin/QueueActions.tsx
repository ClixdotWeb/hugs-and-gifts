"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { setItemCheck } from "@/app/admin/order-actions";
import type { ItemCheck } from "@/lib/shop-types";

/**
 * The two choices on the personalisation queue: approve the item for printing, or ask the customer
 * for a new photo (marks it and opens WhatsApp with the message ready, in one click).
 */
export function QueueActions({ id, itemId, check, whatsapp }: { id: string; itemId: string; check: ItemCheck; whatsapp: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const go = (fn: () => ReturnType<typeof setItemCheck>) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (r.ok) router.refresh();
      else setError(r.error);
    });
  const waiting = check === "reupload";
  return (
    <div className="flex flex-col items-stretch gap-2 sm:w-44">
      <button
        type="button"
        disabled={pending}
        onClick={() => go(() => setItemCheck(id, itemId, "approved"))}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#11795C] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0d634b] disabled:opacity-60"
      >
        <Check className="size-4" aria-hidden="true" /> Approve
      </button>
      {waiting ? (
        <a href={whatsapp} target="_blank" rel="noreferrer" className="rounded-xl px-4 py-2 text-center text-sm font-semibold text-amber-800 hover:bg-amber-50">
          Waiting for new photo · remind
        </a>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            // open WhatsApp straight away (browsers block windows opened after a delay), then mark it
            window.open(whatsapp, "_blank", "noopener");
            go(() => setItemCheck(id, itemId, "reupload"));
          }}
          className="rounded-xl px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-line hover:bg-surface disabled:opacity-60"
        >
          Needs a new photo
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
