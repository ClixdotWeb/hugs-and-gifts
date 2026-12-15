import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = { title: "Sign in" };

export default function AdminLogin({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      {/* soft brand backdrop */}
      <div className="pointer-events-none absolute -left-32 -top-32 size-[520px] rounded-full bg-brand-100 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-[480px] rounded-full bg-[#DCEBFA] blur-3xl" aria-hidden="true" />
      <Suspense>
        <LoginForm searchParams={searchParams} hasPassword={!!process.env.ADMIN_PASSWORD && !!process.env.ADMIN_EMAIL} />
      </Suspense>
    </div>
  );
}
