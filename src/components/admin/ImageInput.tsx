"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { signAssetUpload } from "@/app/admin/record-actions";

/** uploads one image to Cloudinary (signed by the server) and returns its address */
export async function uploadImage(file: File, folder: string) {
  const sig = await signAssetUpload(folder);
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.apiKey);
  form.append("signature", sig.signature);
  form.append("timestamp", sig.timestamp);
  form.append("folder", sig.folder);
  form.append("allowed_formats", sig.allowed_formats);
  const res = await fetch(sig.uploadUrl, { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? "Upload failed");
  return data.secure_url as string;
}

/** an image field: upload a file or paste a link */
export function ImageInput({ value, onChange, folder = "media", id }: { value: string; onChange: (v: string) => void; folder?: string; id?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-start gap-3">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {value ? (
          <>
            <Image src={value} alt="" fill sizes="96px" className="object-cover" />
            <button type="button" onClick={() => onChange("")} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-ink shadow">
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </>
        ) : (
          <span className="flex h-full items-center justify-center text-muted">{busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-6" aria-hidden="true" />}</span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-outline px-4 py-2 text-sm">
          {busy ? "Uploading…" : value ? "Replace image" : "Upload image"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            setError(undefined);
            try {
              onChange(await uploadImage(f, folder));
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="…or paste an image link" className="admin-input text-sm" />
        {error && <p className="text-xs text-sale">{error}</p>}
      </div>
    </div>
  );
}
