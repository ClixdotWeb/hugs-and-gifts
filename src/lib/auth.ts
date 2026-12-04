"use client";

import { createPersistedStore } from "./persisted-store";

export interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  label: "Home" | "Work" | "Other";
  isDefault?: boolean;
}

export interface CreditEntry {
  id: string;
  date: string;
  amount: number; // positive = earned, negative = spent
  note: string;
}

export interface User {
  phone: string;
  name: string;
  email: string;
}

interface AuthState {
  user: User | null;
  addresses: Address[];
  credits: CreditEntry[];
}

export const authStore = createPersistedStore<AuthState>("ks-auth", {
  user: null,
  addresses: [],
  credits: [],
});

export const useAuth = authStore.useStore;

/**
 * OTP — TEST MODE.
 * No SMS is sent: any 10-digit number works and the code is always TEST_OTP.
 * Replace sendOtp/verifyOtp with calls to your SMS provider (MSG91, Twilio, Supabase Auth…).
 */
export const TEST_OTP = "123456";

export async function sendOtp(phone: string) {
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error("Enter a valid 10-digit Indian mobile number.");
  await new Promise((r) => setTimeout(r, 500));
  return { sent: true };
}

export async function verifyOtp(phone: string, otp: string, profile?: { name: string; email: string }) {
  await new Promise((r) => setTimeout(r, 400));
  if (otp !== TEST_OTP) throw new Error("That code doesn't match. In test mode the code is 123456.");
  authStore.set((s) => {
    const isNew = !s.user || s.user.phone !== phone;
    const welcome: CreditEntry[] =
      isNew && s.credits.length === 0
        ? [{ id: `cr_${Date.now()}`, date: new Date().toISOString(), amount: 100, note: "Welcome bonus" }]
        : [];
    return {
      ...s,
      user: {
        phone,
        name: profile?.name || s.user?.name || "",
        email: profile?.email || s.user?.email || "",
      },
      credits: [...welcome, ...s.credits],
    };
  });
}

export function logout() {
  authStore.set((s) => ({ ...s, user: null }));
}

export function updateProfile(p: Partial<User>) {
  authStore.set((s) => (s.user ? { ...s, user: { ...s.user, ...p } } : s));
}

export function creditBalance(credits: CreditEntry[]) {
  return credits.reduce((n, c) => n + c.amount, 0);
}

export function addCredit(amount: number, note: string) {
  if (!amount) return;
  authStore.set((s) => ({
    ...s,
    credits: [{ id: `cr_${Date.now()}${Math.random().toString(36).slice(2, 5)}`, date: new Date().toISOString(), amount, note }, ...s.credits],
  }));
}

export function saveAddress(a: Omit<Address, "id"> & { id?: string }) {
  const id = a.id ?? `ad_${Date.now().toString(36)}`;
  authStore.set((s) => {
    let list = s.addresses.filter((x) => x.id !== id);
    if (a.isDefault || list.length === 0) list = list.map((x) => ({ ...x, isDefault: false }));
    const isDefault = a.isDefault || list.length === 0;
    return { ...s, addresses: [{ ...a, id, isDefault }, ...list] };
  });
  return id;
}

export function deleteAddress(id: string) {
  authStore.set((s) => ({ ...s, addresses: s.addresses.filter((x) => x.id !== id) }));
}
