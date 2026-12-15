import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Box, CheckCircle2, Clock, Database, EyeOff, ImageOff, Layers3, Package, PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { StatusPill, Thumb } from "@/components/admin/bits";
import { realCategories } from "@/data/categories";
import { fromPrice } from "@/data/products";
import { connection } from "next/server";
import { IndianRupee, ShoppingBag, Truck, WandSparkles } from "lucide-react";
import { StatTile } from "@/components/admin/ui";
import { StorageNotice } from "@/components/admin/StorageNotice";
import { SampleDataCard } from "@/components/admin/SampleDataCard";
import { ensureSampleData, sampleDataState } from "@/lib/admin/sample-data";
import { listOrders } from "@/lib/admin/orders";
import { storageMode } from "@/lib/admin/store";
import { listAdminProducts } from "@/lib/admin/products";
import { threeDOf } from "@/lib/admin/three-d";
import { formatINR } from "@/lib/format";

export const metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Welcome back"
        subtitle="Here's how your shop looks today."
        actions={
          <Link href="/admin/products/new" className="btn-primary px-5 py-2.5">
            <PlusCircle className="size-4" aria-hidden="true" /> Add product
          </Link>
        }
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white" />}>
        <Overview />
      </Suspense>
    </>
  );
}

async function Overview() {
  await connection();
  // the first time the dashboard opens, fill it with sample data so every page has something to show
  let samples: Awaited<ReturnType<typeof sampleDataState>> = "none";
  try {
    await ensureSampleData();
    samples = await sampleDataState();
  } catch {}
  const { items, error } = await listAdminProducts();
  let orders: Awaited<ReturnType<typeof listOrders>> = [];
  try {
    orders = await listOrders();
  } catch {}
  const weekAgo = new Date(new Date().setHours(0, 0, 0, 0) - 6 * 864e5);
  const week = orders.filter((o) => o.stage !== "Cancelled" && new Date(o.createdAt) >= weekAgo);
  const toCheck = orders.filter((o) => o.stage !== "Cancelled").reduce((n, o) => n + Object.values(o.itemChecks ?? {}).filter((c) => c !== "approved").length, 0);
  const fresh = orders.filter((o) => o.stage === "New" || o.stage === "Checking photos").length;
  const toShip = orders.filter((o) => o.stage === "Packed").length;
  const live = items.filter((i) => i.status === "published");
  const withThreeD = live.filter((i) => threeDOf(i.product).on);
  const drafts = items.filter((i) => i.status === "draft");
  const hidden = items.filter((i) => i.status === "hidden");
  const noPhoto = items.filter((i) => i.status !== "hidden" && i.product.images.length === 0);
  const threeDOff = live.filter((i) => i.product.view3d?.enabled === false);
  const recent = items.filter((i) => i.updatedAt).sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")).slice(0, 6);
  const pct = live.length ? Math.round((withThreeD.length / live.length) * 100) : 0;
  const byCategory = realCategories
    .map((c) => {
      const inCat = live.filter((i) => i.product.category === c.slug);
      return { c, total: inCat.length, threeD: inCat.filter((i) => threeDOf(i.product).on).length };
    })
    .filter((x) => x.total);

  return (
    <div className="space-y-6">
      {error ? <DatabaseNotice error={error} /> : storageMode() === "file" && <StorageNotice />}
      <SampleDataCard state={samples} />

      {/* orders */}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile Icon={ShoppingBag} label="New orders" value={fresh} note="Waiting to start" tone="blue" href="/admin/orders" />
        <StatTile Icon={WandSparkles} label="Photos to check" value={toCheck} note="In the personalisation queue" tone="amber" href="/admin/personalisation" />
        <StatTile Icon={Truck} label="Ready to ship" value={toShip} note="Packed, waiting for the courier" tone="teal" href="/admin/dispatch" />
        <StatTile Icon={IndianRupee} label="Sales this week" value={formatINR(week.reduce((n, o) => n + o.totals.total, 0))} note={`${week.length} order${week.length === 1 ? "" : "s"} in 7 days`} tone="green" href="/admin/reports?days=7" />
      </ul>

      {/* stats */}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat Icon={Package} label="Live products" value={live.length} note={`${items.length} in total`} tone="brand" />
        <Stat Icon={Box} label="Shown in 3D" value={withThreeD.length} note={`${pct}% of live products`} tone="teal" />
        <Stat Icon={Clock} label="Drafts" value={drafts.length} note={drafts.length ? "Waiting to go live" : "Nothing waiting"} tone="amber" />
        <Stat Icon={EyeOff} label="Hidden" value={hidden.length} note="Off the site" tone="slate" />
      </ul>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* 3D coverage */}
        <section className="rounded-3xl bg-white p-6 ring-1 ring-line">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-brand-900">3D coverage</h2>
              <p className="text-sm text-muted">Live products that customers can turn in 3D, by category</p>
            </div>
            <span className="rounded-full bg-[#E7F6F1] px-3 py-1 text-sm font-bold text-[#11795C]">{pct}%</span>
          </div>
          <ul className="space-y-3.5">
            {byCategory.map(({ c, total, threeD }) => (
              <li key={c.slug}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <Link href={`/admin/products?category=${c.slug}`} className="font-semibold text-ink hover:text-brand">
                    {c.name}
                  </Link>
                  <span className="tabular-nums text-muted">
                    {threeD} of {total}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand" style={{ width: `${(threeD / total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* needs attention */}
        <section className="rounded-3xl bg-white p-6 ring-1 ring-line">
          <h2 className="font-heading text-lg font-bold text-brand-900">Needs attention</h2>
          <p className="mb-4 text-sm text-muted">Small things that make the shop look its best</p>
          {noPhoto.length + drafts.length + threeDOff.length === 0 ? (
            <p className="flex items-center gap-2 rounded-2xl bg-[#E7F6F1] p-4 text-sm font-semibold text-[#11795C]">
              <CheckCircle2 className="size-5" aria-hidden="true" /> Everything looks great.
            </p>
          ) : (
            <ul className="space-y-2">
              {noPhoto.map((i) => (
                <Attention key={`p-${i.product.slug}`} href={`/admin/products/${i.product.slug}`} Icon={ImageOff} text={`${i.product.name} has no photo`} />
              ))}
              {drafts.map((i) => (
                <Attention key={`d-${i.product.slug}`} href={`/admin/products/${i.product.slug}`} Icon={Clock} text={`${i.product.name} is a draft`} />
              ))}
              {threeDOff.map((i) => (
                <Attention key={`3-${i.product.slug}`} href={`/admin/products/${i.product.slug}`} Icon={Layers3} text={`3D is off for ${i.product.name}`} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* recently edited */}
      <section className="rounded-3xl bg-white p-6 ring-1 ring-line">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-lg font-bold text-brand-900">Recently edited</h2>
          <Link href="/admin/products" className="text-sm font-semibold text-brand hover:underline">
            All products
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">Products you add or change in the dashboard will show up here.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((i) => (
              <li key={i.product.slug}>
                <Link href={`/admin/products/${i.product.slug}`} className="flex items-center gap-4 py-3 hover:bg-surface/50">
                  <Thumb src={i.product.images[0]} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{i.product.name}</span>
                    <span className="block text-xs text-muted">Updated {new Date(i.updatedAt!).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </span>
                  <span className="hidden text-sm font-semibold tabular-nums sm:block">{formatINR(fromPrice(i.product))}</span>
                  <StatusPill status={i.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand",
  teal: "bg-[#E7F6F1] text-[#11795C]",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-surface text-muted",
};

function Stat({ Icon, label, value, note, tone }: { Icon: typeof Package; label: string; value: number; note: string; tone: keyof typeof TONES }) {
  return (
    <li className="rounded-3xl bg-white p-5 ring-1 ring-line">
      <span className={`flex size-11 items-center justify-center rounded-2xl ${TONES[tone]}`}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 font-heading text-3xl font-bold tabular-nums text-brand-900">{value}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink">{label}</p>
      <p className="text-xs text-muted">{note}</p>
    </li>
  );
}

function Attention({ href, Icon, text }: { href: string; Icon: typeof Package; text: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-2xl bg-surface/70 px-3.5 py-2.5 text-sm hover:bg-surface">
        <Icon className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{text}</span>
        <span className="text-xs font-semibold text-brand">Fix</span>
      </Link>
    </li>
  );
}

function DatabaseNotice({ error }: { error?: string }) {
  return (
    <section className="rounded-3xl bg-brand-900 p-6 text-white">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/10">
          {error ? <AlertTriangle className="size-5" aria-hidden="true" /> : <Database className="size-5" aria-hidden="true" />}
        </span>
        <div>
          <h2 className="font-heading text-lg font-bold text-white">{error ? "The database needs a look" : "Saving on this computer for now"}</h2>
          {error ? (
            <p className="mt-1 text-sm text-white/80">{error}</p>
          ) : (
            <p className="mt-1 text-sm text-white/80">Everything you save is kept in <code className="rounded bg-white/10 px-1">.data/store.json</code> in the project folder. That works on your computer, but most web hosts can&apos;t save files, so connect a free Supabase database before the site goes live:</p>
          )}
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-white/90">
            <li>Create a free project at supabase.com.</li>
            <li>
              Open <b>SQL Editor → New query</b>, paste <code className="rounded bg-white/10 px-1">supabase/schema.sql</code> from this project and press <b>Run</b>.
            </li>
            <li>
              In <b>Project Settings → API</b>, copy the <b>Project URL</b> and the <b>service_role</b> key into <code className="rounded bg-white/10 px-1">.env.local</code> as <code className="rounded bg-white/10 px-1">SUPABASE_URL</code> and{" "}
              <code className="rounded bg-white/10 px-1">SUPABASE_SERVICE_ROLE_KEY</code>, then restart the site.
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
