import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { listRecords } from "@/lib/admin/store";
import { ADMIN_COOKIE, verifySession } from "@/lib/admin/session";
import type { Subscriber } from "@/lib/shop-types";

/** the newsletter list as a CSV file (subscribed people only) */
export async function GET() {
  if (!(await verifySession((await cookies()).get(ADMIN_COOKIE)?.value))) return new NextResponse("Sign in first", { status: 401 });
  const rows = (await listRecords<Subscriber>("newsletter")).filter((r) => r.data.status === "Subscribed");
  const csv = ["email,source,joined", ...rows.map((r) => [r.data.email, r.data.source, r.created_at.slice(0, 10)].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="newsletter.csv"' } });
}
