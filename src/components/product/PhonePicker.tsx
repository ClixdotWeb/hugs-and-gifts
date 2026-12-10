"use client";

import { PHONE_BRANDS, brandOfModel } from "@/data/phone-models";
import { SelectMenu } from "@/components/ui/SelectMenu";

/** phone cases: pick the brand, then the model (each model is one of the product's sizes) */
export function PhonePicker({ sizeId, sizes, onChange }: { sizeId: string; sizes: { id: string; label: string }[]; onChange: (id: string) => void }) {
  const has = (id: string) => sizes.some((s) => s.id === id);
  const brands = PHONE_BRANDS.filter((b) => b.models.some((m) => has(m.id)));
  const brandId = brandOfModel(sizeId) ?? brands[0]?.id;
  const models = (brands.find((b) => b.id === brandId) ?? brands[0])?.models.filter((m) => has(m.id)) ?? [];
  return (
    <div className="grid grid-cols-2 gap-3">
      <SelectMenu
        label="Brand"
        value={brandId ?? ""}
        options={brands.map((b) => ({ value: b.id, label: b.name }))}
        onChange={(v) => {
          const first = brands.find((x) => x.id === v)?.models.find((m) => has(m.id));
          if (first) onChange(first.id);
        }}
      />
      <SelectMenu label="Model" align="right" value={sizeId} options={models.map((m) => ({ value: m.id, label: m.name, badge: m.isNew ? "New" : undefined }))} onChange={onChange} />
    </div>
  );
}
