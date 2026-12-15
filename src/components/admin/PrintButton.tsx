"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary px-5 py-2.5">
      <Printer className="size-4" aria-hidden="true" /> Print
    </button>
  );
}
