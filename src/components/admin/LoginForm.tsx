"use client";

import { use, useActionState, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { login } from "@/app/admin/actions";

export function LoginForm({ searchParams, hasPassword }: { searchParams: Promise<Record<string, string | string[] | undefined>>; hasPassword: boolean }) {
  const sp = use(searchParams);
  const next = typeof sp.next === "string" ? sp.next : "/admin";
  const [state, action, pending] = useActionState(login, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="relative w-full max-w-sm rounded-[1.75rem] bg-white p-7 shadow-[0_30px_80px_-30px_rgba(29,53,87,0.45)] ring-1 ring-line sm:p-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-900 font-heading text-lg font-bold text-white">H&amp;G</span>
        <div>
          <p className="font-heading text-xl font-bold text-brand-900">H&amp;G Studio</p>
          <p className="text-sm text-muted">Your shop&apos;s dashboard</p>
        </div>
      </div>
      {!hasPassword ? (
        <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          Add <code className="rounded bg-white px-1">ADMIN_PASSWORD=…</code> to <code className="rounded bg-white px-1">.env.local</code> and restart the site to turn the dashboard on.
        </p>
      ) : (
        <>
          <input type="hidden" name="next" value={next} />
          <label htmlFor="admin-password" className="mb-1.5 block text-sm font-bold">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="admin-password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              autoFocus
              required
              className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-11 text-[15px] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-surface">
              {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          {state?.error && (
            <p role="alert" className="mt-2 text-sm text-sale">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary mt-5 w-full py-3 text-base">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </>
      )}
    </form>
  );
}
