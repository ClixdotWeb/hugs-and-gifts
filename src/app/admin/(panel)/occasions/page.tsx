import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading, Panel } from "@/components/admin/ui";
import { SectionPage } from "@/components/admin/SectionPage";
import { OCCASION_LABEL } from "@/lib/admin/sections";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata = { title: "Occasions" };

/** fixed-date gifting days, worked out for the coming year (festivals that follow the lunar calendar are added by hand below) */
function upcomingFixed(now: Date) {
  const nth = (y: number, m: number, weekday: number, n: number) => {
    const d = new Date(y, m, 1);
    d.setDate(1 + ((weekday - d.getDay() + 7) % 7) + (n - 1) * 7);
    return d;
  };
  const make = (name: string, at: (y: number) => Date) => {
    const y = now.getFullYear();
    let d = at(y);
    if (d.getTime() < now.getTime() - 864e5) d = at(y + 1);
    return { name, date: d };
  };
  return [
    make("Valentine's Day", (y) => new Date(y, 1, 14)),
    make("Women's Day", (y) => new Date(y, 2, 8)),
    make("Mother's Day", (y) => nth(y, 4, 0, 2)),
    make("Father's Day", (y) => nth(y, 5, 0, 3)),
    make("Friendship Day", (y) => nth(y, 7, 0, 1)),
    make("Teachers' Day", (y) => new Date(y, 8, 5)),
    make("Children's Day", (y) => new Date(y, 10, 14)),
    make("Christmas", (y) => new Date(y, 11, 25)),
    make("New Year", (y) => new Date(y, 0, 1)),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());
}

export default function OccasionsPage() {
  return (
    <SectionPage
      section="occasion_dates"
      title="Occasions"
      subtitle="The gifting calendar: which products suit each occasion, and the dates to plan offers around."
      addLabel="Add a date"
      before={
        <Suspense fallback={<Loading h="h-64" />}>
          <Overview />
        </Suspense>
      }
      meta={() => {
        const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
        return (r) => {
          const days = Math.round((new Date(String(r.data.date)).getTime() - today) / 864e5);
          return { daysLeft: days < 0 ? "Past" : days === 0 ? "Today" : `${days} days`, occasionName: OCCASION_LABEL[String(r.data.occasion)] };
        };
      }}
    />
  );
}

async function Overview() {
  await connection();
  const { items } = await listAdminProducts();
  const live = items.filter((i) => i.status === "published");
  const counts = Object.entries(OCCASION_LABEL).map(([slug, name]) => ({ slug, name, n: live.filter((i) => i.product.occasions?.includes(slug as never)).length }));
  const now = new Date();
  return (
    <div className="mb-6 grid gap-6 xl:grid-cols-2">
      <Panel title="Products by occasion" subtitle="Set in each product's editor under “In the shop”">
        <ul className="grid gap-2 sm:grid-cols-2">
          {counts.map((c) => (
            <li key={c.slug} className="flex items-center justify-between rounded-xl bg-surface/60 px-3 py-2 text-sm">
              <span>{c.name}</span>
              <span className={c.n ? "font-semibold tabular-nums" : "tabular-nums text-amber-700"}>{c.n || "none"}</span>
            </li>
          ))}
        </ul>
        <Link href="/admin/products" className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
          Tag products →
        </Link>
      </Panel>
      <Panel title="Coming up" subtitle="Fixed-date gifting days. Add Rakhi, Diwali, Karwa Chauth and others below — their dates change each year.">
        <ul className="space-y-2">
          {upcomingFixed(now)
            .slice(0, 6)
            .map((d) => {
              const days = Math.ceil((d.date.getTime() - now.getTime()) / 864e5);
              return (
                <li key={d.name} className="flex items-center justify-between rounded-xl bg-surface/60 px-3 py-2 text-sm">
                  <span className="font-semibold">{d.name}</span>
                  <span className="text-muted">
                    {d.date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                    <b className={days <= 21 ? "text-red-700" : "text-ink"}>{days <= 0 ? "today" : `${days} days`}</b>
                  </span>
                </li>
              );
            })}
        </ul>
      </Panel>
    </div>
  );
}
