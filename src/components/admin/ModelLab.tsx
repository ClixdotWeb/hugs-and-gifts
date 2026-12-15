"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Box, PlusCircle } from "lucide-react";
import { useSampleArt } from "@/components/product/ProductGallery";
import type { ProductModel } from "@/components/editor/Viewer3D";
import { cn } from "@/lib/format";

const Viewer3D = dynamic(() => import("@/components/editor/Viewer3D"), { ssr: false, loading: () => <Note text="Loading the 3D viewer…" /> });

export interface LabModel {
  key: string;
  label: string;
  model?: ProductModel;
  finish?: "acrylic" | "canvas";
  variant?: string;
  w: number;
  h: number;
  slots?: { x: number; y: number; w: number; h: number }[];
  template?: Parameters<typeof useSampleArt>[4];
  phone?: string;
  products: { slug: string; name: string }[];
}

/** every 3D model the shop can show, with sample photos, and the products that use it */
export function ModelLab({ models }: { models: LabModel[] }) {
  const [key, setKey] = useState(models[0]?.key);
  const m = models.find((x) => x.key === key) ?? models[0];
  const art = useSampleArt(true, (m.slots?.length ?? 1) >= 2, m.w / m.h, m.slots, m.template);
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
      <section className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        <div className="relative aspect-[4/3] bg-surface">
          {art ? <Viewer3D key={m.key} art={art} model={m.model} finish={m.finish} variant={m.variant} slots={m.slots} phone={m.phone} w={m.w} h={m.h} sideButtons={false} /> : <Note text="Preparing sample photos…" />}
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-900 shadow-soft ring-1 ring-line">
            {m.label} · drag to turn
          </span>
        </div>
        <div className="flex items-start gap-4 p-5">
          <div className="min-w-0 flex-1">
            <p className="font-heading text-lg font-bold text-brand-900">{m.label}</p>
            {m.products.length ? (
              <p className="mt-0.5 line-clamp-1 text-sm text-muted">
                Used by{" "}
                {m.products.slice(0, 3).map((p, i) => (
                  <span key={p.slug}>
                    {i > 0 && ", "}
                    <Link href={`/admin/products/${p.slug}`} className="font-semibold text-brand hover:underline">
                      {p.name}
                    </Link>
                  </span>
                ))}
                {m.products.length > 3 && ` +${m.products.length - 3} more`}
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-muted">Not used by any product yet.</p>
            )}
          </div>
          <Link
            href={`/admin/products/new?model=${encodeURIComponent(m.key)}`}
            title={`Create a product with the ${m.label} model`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-900 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-brand"
          >
            <PlusCircle className="size-4" aria-hidden="true" /> Use model
          </Link>
        </div>
      </section>
      <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
        <p className="mb-3 px-1 text-sm font-bold">{models.length} models</p>
        <ul className="grid max-h-[620px] grid-cols-2 gap-1.5 overflow-y-auto pr-1">
          {models.map((x) => (
            <li key={x.key}>
              <button
                type="button"
                onClick={() => setKey(x.key)}
                aria-pressed={x.key === m.key}
                className={cn("flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold ring-1", x.key === m.key ? "bg-brand-50 text-brand ring-brand" : "ring-line hover:bg-surface")}
              >
                <Box className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{x.label}</span>
                {x.products.length > 0 && <span className="ml-auto text-xs text-muted">{x.products.length}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Note({ text }: { text: string }) {
  return (
    <div className="flex size-full items-center justify-center">
      <p className="text-sm text-muted">{text}</p>
    </div>
  );
}
