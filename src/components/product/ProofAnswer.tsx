"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { answerProof } from "@/app/proof/actions";

export function ProofAnswer({ token }: { token: string }) {
  const [comment, setComment] = useState("");
  const [done, setDone] = useState<"approved" | "changes">();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const send = (approve: boolean) =>
    start(async () => {
      setError(undefined);
      const r = await answerProof(token, approve, comment);
      if (r.ok) setDone(approve ? "approved" : "changes");
      else setError(r.error);
    });
  if (done)
    return (
      <p role="status" className="flex items-start gap-3 rounded-2xl bg-[#E7F6F1] p-5 text-[#11795C]">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        {done === "approved" ? "Thank you! Your gift goes to print now. We'll let you know when it ships." : "Thanks — we've got your changes and will send a new preview soon."}
      </p>
    );
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="label">Anything to change? (optional when approving)</span>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} className="input min-h-[5rem] py-2" placeholder="e.g. Make the name a little bigger" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-sale">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={pending} onClick={() => send(true)} className="btn-primary px-6 py-3">
          Approve &amp; print
        </button>
        <button type="button" disabled={pending} onClick={() => send(false)} className="btn-outline px-6 py-3">
          Request changes
        </button>
      </div>
    </div>
  );
}
