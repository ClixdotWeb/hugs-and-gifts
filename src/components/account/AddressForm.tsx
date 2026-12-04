"use client";

import { useState } from "react";
import type { Address } from "@/lib/auth";
import { INDIAN_STATES } from "@/data/india";

export type AddressDraft = Omit<Address, "id"> & { id?: string };

export const emptyAddress = (): AddressDraft => ({
  name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  label: "Home",
});

export function validateAddress(a: AddressDraft) {
  const e: Partial<Record<keyof AddressDraft, string>> = {};
  if (a.name.trim().length < 2) e.name = "Enter the recipient's name.";
  if (!/^[6-9]\d{9}$/.test(a.phone)) e.phone = "Enter a 10-digit mobile number.";
  if (a.line1.trim().length < 5) e.line1 = "Enter house number and street.";
  if (a.city.trim().length < 2) e.city = "Enter a city.";
  if (!a.state) e.state = "Choose a state.";
  if (!/^[1-9]\d{5}$/.test(a.pincode)) e.pincode = "Enter a 6-digit PIN code.";
  return e;
}

export function AddressForm({
  value,
  onChange,
  errors = {},
}: {
  value: AddressDraft;
  onChange: (a: AddressDraft) => void;
  errors?: Partial<Record<keyof AddressDraft, string>>;
}) {
  const [touched] = useState(true);
  const set = (k: keyof AddressDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  const field = (k: keyof AddressDraft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={wide ? "sm:col-span-2" : ""}>
      <span className="label">{label}</span>
      <input
        className="input"
        value={(value[k] as string) ?? ""}
        onChange={set(k)}
        aria-invalid={touched && !!errors[k]}
        aria-describedby={errors[k] ? `err-${k}` : undefined}
        {...props}
      />
      {errors[k] && (
        <span id={`err-${k}`} className="mt-1 block text-xs text-sale">
          {errors[k]}
        </span>
      )}
    </label>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {field("name", "Full name", { autoComplete: "name" })}
      {field("phone", "Mobile number", { autoComplete: "tel-national", inputMode: "numeric", maxLength: 10 })}
      {field("line1", "House no., building, street", { autoComplete: "address-line1" }, true)}
      {field("line2", "Area, landmark (optional)", { autoComplete: "address-line2" }, true)}
      {field("pincode", "PIN code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 })}
      {field("city", "City", { autoComplete: "address-level2" })}
      <label>
        <span className="label">State</span>
        <select className="input" value={value.state} onChange={set("state")} autoComplete="address-level1" aria-invalid={!!errors.state}>
          <option value="">Select state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {errors.state && <span className="mt-1 block text-xs text-sale">{errors.state}</span>}
      </label>
      <fieldset>
        <legend className="label">Address type</legend>
        <div className="flex gap-2">
          {(["Home", "Work", "Other"] as const).map((l) => (
            <label key={l} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-50 has-[:checked]:text-brand has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent`}>
              <input type="radio" name="addr-label" className="sr-only" checked={value.label === l} onChange={() => onChange({ ...value, label: l })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
