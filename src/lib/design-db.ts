"use client";

/**
 * Saved designs (including the original photo files) live in IndexedDB,
 * because they are far too large for localStorage. The cart only keeps the
 * design id and a small thumbnail. When you add a backend, upload the photos
 * from here at checkout and store the returned URLs on the order instead.
 */
import type { DesignState } from "@/components/editor/types";

export interface StoredPhoto {
  id: string;
  name: string;
  width: number;
  height: number;
  blob: Blob;
}

export interface StoredDesign {
  id: string;
  productSlug: string;
  design: DesignState;
  photos: StoredPhoto[];
  thumbnail: string;
  updatedAt: number;
}

const DB = "ks-designs";
const STORE = "designs";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const saveDesign = (d: StoredDesign) => tx("readwrite", (s) => s.put(d));
export const loadDesign = (id: string) => tx<StoredDesign | undefined>("readonly", (s) => s.get(id));
export const deleteDesign = (id: string) => tx("readwrite", (s) => s.delete(id));
