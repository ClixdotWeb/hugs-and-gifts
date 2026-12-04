import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/account/LoginForm";

export const metadata: Metadata = { title: "Log in or register", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="container-x flex justify-center py-10">
      <Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-3xl bg-surface" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
