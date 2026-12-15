"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FlaskConical, Trash2 } from "lucide-react";
import { loadSamples, removeSamples } from "@/app/admin/record-actions";

/** says when the dashboard shows sample data, with a button to remove it (or load it again) */
export function SampleDataCard({ state }: { state: "loaded" | "removed" | "none" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  const run = (fn: typeof loadSamples) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (r.ok) {
        setConfirm(false);
        router.refresh();
      } else setError(r.error);
    });
  if (state !== "loaded")
    return (
      <p className="text-right text-xs text-muted">
        Want to try things out?{" "}
        <button type="button" disabled={pending} onClick={() => run(loadSamples)} className="font-semibold text-brand hover:underline">
          {pending ? "Loading…" : "Load sample data"}
        </button>
      </p>
    );
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm ring-1 ring-amber-200">
      <FlaskConical className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-amber-900">
        <b>You&apos;re looking at sample data.</b> The orders, customers, coupons and other examples are made up so you can try every page. Nothing here is shown to shoppers.
      </span>
      {confirm ? (
        <span className="flex items-center gap-2">
          Remove all sample data?
          <button type="button" disabled={pending} onClick={() => run(removeSamples)} className="rounded-xl bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700">
            {pending ? "Removing…" : "Remove"}
          </button>
          <button type="button" onClick={() => setConfirm(false)} className="rounded-xl px-3 py-1.5 font-semibold text-ink hover:bg-white">
            Keep
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 font-semibold text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100">
          <Trash2 className="size-4" aria-hidden="true" /> Remove sample data
        </button>
      )}
      {error && <p className="w-full text-sm text-red-700">{error}</p>}
    </div>
  );
}
