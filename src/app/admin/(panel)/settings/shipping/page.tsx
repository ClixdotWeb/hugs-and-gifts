import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/AdminShell";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { Loading } from "@/components/admin/ui";
import { DEFAULT_SHIPPING, getSettings } from "@/lib/store-config";

export const metadata = { title: "Shipping & delivery" };

export default function ShippingSettingsPage() {
  return (
    <>
      <PageHeader title="Shipping & delivery" subtitle="What delivery costs customers. The cart and checkout use these straight away." />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await connection();
  return <SettingsForm which="shipping" initial={{ ...(await getSettings("shipping", DEFAULT_SHIPPING)) }} />;
}
