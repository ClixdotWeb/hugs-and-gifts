"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { HardDrive, X } from "lucide-react";

const KEY = "hg-admin-storage-note-hidden";
const noop = () => () => {};

/** a one-line note that the dashboard is saving on this computer, with a link to set up the database */
export function StorageNotice() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [hidden, setHidden] = useState(false);
  if (!mounted || hidden || localStorage.getItem(KEY)) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white px-4 py-2.5 text-sm ring-1 ring-line">
      <HardDrive className="size-4 shrink-0 text-brand" aria-hidden="true" />
      <span className="text-muted">
        Everything is saved on this computer for now. Before the site goes live,{" "}
        <Link href="/admin/settings/database" className="font-semibold text-brand hover:underline">
          connect an online database
        </Link>
        .
      </span>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(KEY, "1");
          setHidden(true);
        }}
        aria-label="Hide this note"
        className="ml-auto rounded-lg p-1 text-muted hover:bg-surface hover:text-ink"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
