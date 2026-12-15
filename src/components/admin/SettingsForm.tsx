"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveSettings } from "@/app/admin/record-actions";
import { Field } from "@/components/admin/RecordManager";
import { SETTINGS_FORMS, type FieldDef, type SettingsKey } from "@/lib/admin/sections";

/** one settings page's form (store details, delivery charges, payment options) */
export function SettingsForm({ which, initial }: { which: SettingsKey; initial: Record<string, string | number | boolean> }) {
  const form = SETTINGS_FORMS[which];
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveSettings(which, values);
          setMsg(r.ok ? { ok: true, text: "Saved. The store uses the new settings now." } : { ok: false, text: r.error });
          if (r.ok) router.refresh();
        });
      }}
      className="rounded-3xl bg-white p-6 ring-1 ring-line"
    >
      <h2 className="mb-4 font-heading text-lg font-bold text-brand-900">{form.title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {(form.fields as FieldDef[]).map((f) => (
          <Field key={f.key} f={f} value={values[f.key]} onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary px-6 py-2.5">
          {pending ? "Saving…" : "Save settings"}
        </button>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={msg.ok ? "flex items-center gap-1.5 text-sm font-semibold text-[#11795C]" : "text-sm text-red-700"}>
            {msg.ok && <Check className="size-4" aria-hidden="true" />} {msg.text}
          </p>
        )}
      </div>
    </form>
  );
}
