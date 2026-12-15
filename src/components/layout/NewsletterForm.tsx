"use client";

import { useState } from "react";

/** The newsletter sign-up: saved to the shop (dashboard → Marketing → Newsletter). */
export function NewsletterForm() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  if (done)
    return (
      <p role="status" className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand ring-1 ring-brand-200">
        You&apos;re on the list. Look out for a welcome offer. 💌
      </p>
    );
  return (
    <form
      className="w-full max-w-md"
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email") ?? "");
        if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email.");
        setSending(true);
        setError(undefined);
        try {
          const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
          if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? "Something went wrong. Please try again.");
          setDone(true);
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setSending(false);
        }
      }}
    >
      <div className="flex gap-2 rounded-full bg-white p-1.5 shadow-soft ring-1 ring-brand-200">
        <label className="flex-1">
          <span className="sr-only">Email address</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Your email address"
            className="h-full w-full rounded-full bg-transparent px-4 text-sm text-ink placeholder:text-muted focus:outline-none"
          />
        </label>
        <button type="submit" disabled={sending} className="btn-primary px-5">
          {sending ? "Joining…" : "Subscribe"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-brand">
          {error}
        </p>
      )}
    </form>
  );
}
