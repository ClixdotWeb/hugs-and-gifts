"use client";

import { useState } from "react";

/** Demo contact form — wire `onSubmit` to your email/helpdesk API. */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  if (sent)
    return (
      <p role="status" className="rounded-2xl bg-brand-50 p-6 font-semibold text-success">
        Thanks, your message is on its way. We&apos;ll get back to you soon.
      </p>
    );
  return (
    <form
      className="card card-pad grid grid-gap sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (!String(f.get("name")).trim() || !/^\S+@\S+\.\S+$/.test(String(f.get("email"))) || String(f.get("message")).trim().length < 10) {
          setError("Please add your name, a valid email and a message of at least 10 characters.");
          return;
        }
        setSent(true);
      }}
    >
      <label>
        <span className="label">Name</span>
        <input name="name" className="input" autoComplete="name" required />
      </label>
      <label>
        <span className="label">Email</span>
        <input name="email" type="email" className="input" autoComplete="email" required />
      </label>
      <label>
        <span className="label">Phone (optional)</span>
        <input name="phone" className="input" inputMode="tel" autoComplete="tel" />
      </label>
      <label>
        <span className="label">Order number (if any)</span>
        <input name="order" className="input uppercase" />
      </label>
      <label className="sm:col-span-2">
        <span className="label">Topic</span>
        <select name="topic" className="input">
          <option>Question about an order</option>
          <option>Help with my design</option>
          <option>Bulk or corporate order</option>
          <option>Returns and refunds</option>
          <option>Something else</option>
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="label">Message</span>
        <textarea name="message" rows={5} className="input" required />
      </label>
      {error && (
        <p role="alert" className="text-sm text-sale sm:col-span-2">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary sm:col-span-2 sm:w-fit">
        Send message
      </button>
    </form>
  );
}
