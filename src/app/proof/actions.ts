"use server";

import { changeOrder, getOrder } from "@/lib/admin/orders";
import { getRecord, putRecord } from "@/lib/admin/store";
import type { Proof } from "@/lib/shop-types";

/** the customer's answer to a design proof (from the link the shop sent them) */
export async function answerProof(token: string, approve: boolean, comment: string): Promise<{ ok: boolean; error?: string }> {
  const rec = await getRecord<Proof>("proofs", token);
  if (!rec || rec.data.status === "Draft") return { ok: false, error: "This link isn't valid any more." };
  if (rec.data.status === "Approved") return { ok: false, error: "You've already approved this design." };
  const text = comment.trim().slice(0, 2000);
  if (!approve && text.length < 3) return { ok: false, error: "Tell us what you'd like changed." };
  await putRecord<Proof>("proofs", token, { ...rec.data, status: approve ? "Approved" : "Changes requested", customerComment: text || undefined, respondedAt: new Date().toISOString() }, rec.created_at);
  const o = await getOrder(rec.data.orderId);
  if (o)
    await changeOrder(
      o.id,
      (x) => ({ ...x, stage: approve && x.stage === "Awaiting proof" ? "Printing" : x.stage }),
      approve ? `Customer approved the proof for ${rec.data.itemName}` : `Customer asked for changes to ${rec.data.itemName}: ${text}`,
    );
  return { ok: true };
}
