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
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${mode === "supabase" && ok ? "bg-[#E7F6F1] text-[#11795C]" : "bg-brand-50 text-brand"}`}>
            {mode === "supabase" && ok ? <CheckCircle2 className="size-6" aria-hidden="true" /> : <HardDrive className="size-6" aria-hidden="true" />}
          </span>
          <div>
            <p className="font-heading text-lg font-bold text-brand-900">{mode === "supabase" ? (ok ? "Connected to Supabase" : "Supabase needs a look") : "Saving on this computer"}</p>
            <p className="mt-1 text-sm text-muted">
              {mode === "supabase"
                ? ok
                  ? "Everything you save is stored online and works wherever the site is hosted."
                  : error
                : "Everything you save goes into the file .data/store.json in the project folder. That's perfect while you set up the shop on your computer. Most web hosts (Vercel, Netlify) can't save files, so connect an online database before the site goes live — it's free and takes about five minutes."}
            </p>
          </div>
        </div>
      </Panel>
      {mode !== "supabase" && (
        <Panel title="Connect Supabase (free)">
          <ol className="list-decimal space-y-3 pl-5 text-[15px]">
            <li>
              Create a free account and a new project at <b>supabase.com</b>. Pick the region closest to your customers (e.g. Mumbai).
            </li>
            <li>
              In the project, open <b>SQL Editor → New query</b>. Copy everything in <code className="rounded bg-surface px-1">supabase/schema.sql</code> from this project, paste it and press <b>Run</b>.
            </li>
            <li>
              Open <b>Project Settings → API</b>. Copy the <b>Project URL</b> and the <b>service_role</b> key.
            </li>
            <li>
              In <code className="rounded bg-surface px-1">.env.local</code>, set <code className="rounded bg-surface px-1">SUPABASE_URL=</code> to the URL and <code className="rounded bg-surface px-1">SUPABASE_SERVICE_ROLE_KEY=</code> to the key. Add the same two to your web host&apos;s settings.
            </li>
            <li>Restart the site. This page then shows “Connected to Supabase”.</li>
          </ol>
          <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Keep the service_role key private: never paste it into the website&apos;s code or share it. Anything already saved on this computer stays in .data/store.json — copy over what you need once you&apos;re connected.
          </p>
        </Panel>
      )}
    </div>
  );
}
