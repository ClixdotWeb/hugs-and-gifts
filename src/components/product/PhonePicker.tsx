"use client";

import { PHONE_BRANDS, brandOfModel } from "@/data/phone-models";

/** phone cases: pick the brand, then the model (each model is one of the product's sizes) */
export function PhonePicker({ sizeId, sizes, onChange }: { sizeId: string; sizes: { id: string; label: string }[]; onChange: (id: string) => void }) {
  const has = (id: string) => sizes.some((s) => s.id === id);
  const brands = PHONE_BRANDS.filter((b) => b.models.some((m) => has(m.id)));
  const brandId = brandOfModel(sizeId) ?? brands[0]?.id;
  const models = (brands.find((b) => b.id === brandId) ?? brands[0])?.models.filter((m) => has(m.id)) ?? [];
  const select = "h-12 w-full cursor-pointer rounded-xl border border-line bg-white px-3.5 text-[15px] font-medium focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Brand</span>
        <select
          value={brandId}
          onChange={(e) => {
            const first = brands.find((x) => x.id === e.target.value)?.models.find((m) => has(m.id));
            if (first) onChange(first.id);
          }}
          className={select}
        >
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-bold">Model</span>
        <select value={sizeId} onChange={(e) => onChange(e.target.value)} className={select}>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.isNew ? " · New" : ""}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
