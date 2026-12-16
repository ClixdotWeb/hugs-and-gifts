import { connection } from "next/server";
import { Suspense } from "react";
import { CheckCircle2, HardDrive } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminShell";
import { Loading, Panel } from "@/components/admin/ui";
import { listRecords, storageMode } from "@/lib/admin/store";

export const metadata = { title: "Database" };

export default function DatabasePage() {
  return (
    <>
      <PageHeader title="Database" subtitle="Where the dashboard keeps your orders, products and settings." />
      <Suspense fallback={<Loading />}>
        <Status />
      </Suspense>
    </>
  );
}

async function Status() {
  await connection();
  const mode = storageMode();
  let ok = true;
  let error = "";
  try {
    await listRecords("settings");
  } catch (e) {
    ok = false;
    error = (e as Error).message;
  }
  return (
    <div className="space-y-6">
      <Panel>
        <div className="flex items-start gap-4">
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${mode === "postgres" && ok ? "bg-[#E7F6F1] text-[#11795C]" : "bg-brand-50 text-brand"}`}>
            {mode === "postgres" && ok ? <CheckCircle2 className="size-6" aria-hidden="true" /> : <HardDrive className="size-6" aria-hidden="true" />}
          </span>
          <div>
            <p className="font-heading text-lg font-bold text-brand-900">{mode === "postgres" ? (ok ? "Connected to Postgres" : "The database needs a look") : "Saving on this computer"}</p>
            <p className="mt-1 text-sm text-muted">
              {mode === "postgres"
                ? ok
                  ? "Everything you save is stored online and works wherever the site is hosted."
                  : error
                : "Everything you save goes into the file .data/store.json in the project folder. That's perfect while you set up the shop on your computer. On a server that file is lost whenever the site is rebuilt, so connect Postgres before the site goes live."}
            </p>
          </div>
        </div>
      </Panel>
      {mode !== "postgres" && (
        <Panel title="Connect Postgres">
          <ol className="list-decimal space-y-3 pl-5 text-[15px]">
            <li>Create a PostgreSQL database (for example a PostgreSQL resource in Coolify, next to this site).</li>
            <li>
              Copy its connection URL — <code className="rounded bg-surface px-1">postgres://user:password@host:5432/database</code>. On Coolify, use the internal URL.
            </li>
            <li>
              Set <code className="rounded bg-surface px-1">DATABASE_URL=</code> to it in <code className="rounded bg-surface px-1">.env.local</code> and in your web host&apos;s settings.
            </li>
            <li>Restart the site. The tables are created automatically, and this page then shows “Connected to Postgres”.</li>
          </ol>
          <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Keep the connection URL private: it holds the database password. Anything already saved on this computer stays in .data/store.json — copy over what you need once you&apos;re connected.
          </p>
        </Panel>
      )}
    </div>
  );
}
