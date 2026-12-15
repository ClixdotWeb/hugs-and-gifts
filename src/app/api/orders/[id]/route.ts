import { NextResponse, type NextRequest } from "next/server";
import { CUSTOMER_STAGE, changeOrder, getOrder, openReturnCase } from "@/lib/admin/orders";
import type { ReturnRequest } from "@/lib/orders";

const sameCustomer = (a: string, b: string) => a.replace(/\D/g, "").slice(-10) === b.replace(/\D/g, "").slice(-10);

/** the customer's view of where their order is: needs the order's phone number */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  const phone = req.nextUrl.searchParams.get("phone") ?? "";
  const o = await getOrder(id);
  if (!o || !sameCustomer(o.phone, phone)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ stage: o.stage, status: CUSTOMER_STAGE[o.stage], shipment: o.shipment ?? null });
}

/** the customer cancels, or asks for a return / reprint, from their account page */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  let body: { phone?: string; action?: "cancel" | "return"; returnRequest?: ReturnRequest };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const o = await getOrder(id);
  if (!o || !sameCustomer(o.phone, body.phone ?? "")) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (body.action === "cancel") {
    if (!["New", "Checking photos", "Awaiting proof"].includes(o.stage)) return NextResponse.json({ error: "This order is already being made." }, { status: 409 });
    await changeOrder(id, (x) => ({ ...x, cancelled: true, stage: "Cancelled" }), "Cancelled by the customer");
    return NextResponse.json({ ok: true });
  }
  if (body.action === "return" && body.returnRequest) {
    const r = body.returnRequest;
    const clean: ReturnRequest = {
      itemIds: (Array.isArray(r.itemIds) ? r.itemIds : []).filter((x) => o.items.some((i) => i.id === x)),
      reason: String(r.reason ?? "").slice(0, 200),
      details: String(r.details ?? "").slice(0, 2000),
      resolution: ["refund", "replacement", "credits"].includes(r.resolution) ? r.resolution : "replacement",
      createdAt: new Date().toISOString(),
      status: "Requested",
    };
    const next = await changeOrder(id, (x) => ({ ...x, returnRequest: clean }), `Customer asked for a ${clean.resolution === "replacement" ? "reprint" : clean.resolution}: ${clean.reason}`);
    await openReturnCase(next);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
