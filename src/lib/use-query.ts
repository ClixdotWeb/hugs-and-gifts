"use client";

import { useSyncExternalStore } from "react";

/**
 * Reads the URL query string without `useSearchParams`.
 * `useSearchParams` makes a prerendered page swap its server HTML for a client
 * render, which delays LCP. This hook renders the unfiltered server HTML first
 * and applies the query right after hydration.
 */
const EVENT = "ks:query";

let patched = false;
/** Next.js <Link> navigations change the URL via history.pushState/replaceState — make those observable. */
function patchHistory() {
  if (patched) return;
  patched = true;
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method].bind(window.history);
    window.history[method] = (...args: Parameters<History["pushState"]>) => {
      original(...args);
      queueMicrotask(() => window.dispatchEvent(new Event(EVENT)));
    };
  }
}

function subscribe(cb: () => void) {
  patchHistory();
  window.addEventListener("popstate", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useQueryString() {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
}

/** Replace the query string (no navigation, no scroll) and notify readers. */
export function replaceQuery(params: URLSearchParams) {
  const qs = params.toString();
  patchHistory(); // the patched replaceState dispatches the change event
  window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
}
