"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/config/brand";
import { sendOtp, TEST_OTP, verifyOtp } from "@/lib/auth";
import { cn } from "@/lib/format";

export function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next")?.startsWith("/") ? sp.get("next")! : "/account";
  const [mode, setMode] = useState<"login" | "register">(sp.get("mode") === "register" ? "register" : "login");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(undefined);
    if (mode === "register" && name.trim().length < 2) return setError("Please enter your name.");
    if (mode === "register" && !/^\S+@\S+\.\S+$/.test(email)) return setError("Please enter a valid email.");
    setBusy(true);
    try {
      await sendOtp(phone);
      setStep("otp");
      setResendIn(30);
      setTimeout(() => otpRef.current?.focus(), 50);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    setBusy(true);
    try {
      await verifyOtp(phone, otp, mode === "register" ? { name: name.trim(), email: email.trim() } : undefined);
      router.replace(next);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-line p-6 sm:p-8">
      <div className="mb-6 flex rounded-full bg-surface p-1 text-sm font-semibold" role="tablist" aria-label="Log in or register">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setStep("phone");
              setError(undefined);
            }}
            className={cn("flex-1 rounded-full py-2", mode === m ? "bg-white text-brand shadow" : "text-muted")}
          >
            {m === "login" ? "Log in" : "Register"}
          </button>
        ))}
      </div>

      <h1 className="text-2xl">{mode === "login" ? "Welcome back" : `Join ${brand.name}`}</h1>
      <p className="mt-1 text-sm text-muted">
        {step === "phone" ? "We'll text a 6-digit code to your mobile — no password needed." : `Enter the code sent to +91 ${phone}.`}
      </p>

      {step === "phone" ? (
        <form onSubmit={requestOtp} className="mt-5 space-y-3" noValidate>
          {mode === "register" && (
            <>
              <label className="block">
                <span className="label">Full name</span>
                <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="block">
                <span className="label">Email</span>
                <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
            </>
          )}
          <label className="block">
            <span className="label">Mobile number</span>
            <span className="flex">
              <span className="flex items-center rounded-l-lg border border-r-0 border-line bg-surface px-3 text-sm text-muted">+91</span>
              <input
                className="input rounded-l-none"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                aria-describedby={error ? "login-error" : undefined}
              />
            </span>
          </label>
          {error && (
            <p id="login-error" role="alert" className="text-sm text-sale">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? "Sending…" : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={confirm} className="mt-5 space-y-3">
          <label className="block">
            <span className="label">One-time code</span>
            <input
              ref={otpRef}
              className="input text-center text-2xl tracking-[0.5em]"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <p className="rounded-lg bg-accent-50 px-3 py-2 text-xs">
            <strong>Test mode:</strong> no SMS is sent. Use code <strong>{TEST_OTP}</strong>.
          </p>
          {error && (
            <p role="alert" className="text-sm text-sale">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || otp.length !== 6} className="btn-primary w-full py-3">
            {busy ? "Verifying…" : "Verify & continue"}
          </button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => setStep("phone")} className="font-semibold text-brand hover:underline">
              Change number
            </button>
            <button type="button" disabled={resendIn > 0} onClick={() => requestOtp()} className="font-semibold text-brand hover:underline disabled:text-muted disabled:no-underline">
              {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
