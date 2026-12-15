import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProofAnswer } from "@/components/product/ProofAnswer";
import { getRecord } from "@/lib/admin/store";
import type { Proof } from "@/lib/shop-types";

export const metadata = { title: "Approve your design", robots: { index: false, follow: false } };

/** the page a customer opens from the proof link: see the design, approve it or ask for changes */
export default function ProofPage({ params }: PageProps<"/proof/[token]">) {
  return (
    <div className="container-x max-w-3xl py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <ProofView params={params} />
      </Suspense>
    </div>
  );
}

async function ProofView({ params }: Pick<PageProps<"/proof/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const rec = /^[a-z0-9]{4,40}$/.test(token) ? await getRecord<Proof>("proofs", token) : undefined;
  if (!rec || rec.data.status === "Draft") notFound();
  const p = rec.data;
  return (
    <div>
      <p className="text-sm font-semibold text-brand">Order {p.orderId}</p>
      <h1 className="mt-1 font-heading text-3xl font-bold text-brand-900">Your design is ready to check</h1>
      <p className="mt-1 text-muted">{p.itemName}</p>
      <div className="relative mt-6 aspect-square w-full overflow-hidden rounded-3xl bg-surface ring-1 ring-line sm:aspect-[4/3]">
        <Image src={p.imageUrl} alt={`Preview of ${p.itemName}`} fill sizes="(min-width: 768px) 720px, 100vw" className="object-contain" priority />
      </div>
      {p.note && <p className="mt-5 whitespace-pre-line rounded-2xl bg-surface p-4">{p.note}</p>}
      <div className="mt-6">
        {p.status === "Approved" ? (
          <p className="rounded-2xl bg-[#E7F6F1] p-5 font-semibold text-[#11795C]">You approved this design. It&apos;s being made now.</p>
        ) : (
          <>
            {p.status === "Changes requested" && <p className="mb-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">You asked for changes: “{p.customerComment}”. If this is the updated version, you can approve it below.</p>}
            <ProofAnswer token={token} />
          </>
        )}
      </div>
    </div>
  );
}
