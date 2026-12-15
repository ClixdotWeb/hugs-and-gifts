import { NextResponse, type NextRequest } from "next/server";
import { getRecord, putRecord } from "@/lib/admin/store";
import type { Subscriber } from "@/lib/shop-types";

/** the footer's "Get 10% off" sign-up: saved for the dashboard's Marketing → Newsletter */
export async function POST(req: NextRequest) {
  let email = "";
  try {
    email = String((await req.json())?.email ?? "").trim().toLowerCase();
  } catch {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  const existing = await getRecord<Subscriber>("newsletter", email);
  if (!existing || existing.data.status !== "Subscribed") await putRecord<Subscriber>("newsletter", email, { email, source: "Website footer", status: "Subscribed" });
  return NextResponse.json({ ok: true });
}
