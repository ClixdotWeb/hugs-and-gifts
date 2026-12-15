import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { RecordManager } from "@/components/admin/RecordManager";
import { Loading, Panel } from "@/components/admin/ui";
import { listRecords } from "@/lib/admin/store";

export const metadata = { title: "Fonts & clipart" };

export default function FontsClipartPage() {
  return (
    <>
      <PageHeader title="Fonts & clipart" subtitle="The text styles and stickers customers can add to their designs." />
      <Suspense fallback={<Loading />}>
        <Lists />
      </Suspense>
    </>
  );
}

async function Lists() {
  await connection();
  const [fonts, clipart] = await Promise.all([listRecords<Record<string, unknown>>("fonts"), listRecords<Record<string, unknown>>("clipart")]);
  const families = [...new Set(fonts.map((f) => String(f.data.family ?? "")).filter(Boolean))];
  return (
    <div className="space-y-6">
      {/* load the Google fonts so the previews show in the real typeface */}
      {families.length > 0 && (
        <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?${families.map((f) => `family=${encodeURIComponent(f)}`).join("&")}&display=swap`} />
      )}
      <Panel title="Fonts">
        <RecordManager section="fonts" rows={fonts} />
      </Panel>
      <Panel title="Clipart & stickers">
        <RecordManager section="clipart" rows={clipart} />
      </Panel>
    </div>
  );
}
