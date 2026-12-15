import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Loading } from "@/components/admin/ui";
import { DEFAULT_STORE, getSettings } from "@/lib/store-config";

export const metadata = { title: "Store settings" };

export default function StoreSettingsPage() {
  return (
    <>
      <PageHeader title="Store settings" subtitle="Your business details. They're printed on packing slips." />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await connection();
  return <SettingsForm which="store" initial={{ ...(await getSettings("store", DEFAULT_STORE)) }} />;
}
