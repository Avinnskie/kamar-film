import { STORAGE_ID } from "@/data/brand";
import type { CaptureShot } from "@/data/types";

/* Persists the on-device gallery in IndexedDB so captures survive reloads. */

const DB_NAME = STORAGE_ID;
const STORE = "shots";

interface StoredVariant { blob: Blob; name: string; label: string; savedLink?: string }
interface StoredShot extends Omit<CaptureShot, "variants"> { variants: StoredVariant[] }

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB tidak tersedia."));
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { dbPromise = null; reject(request.error); };
  });
  return dbPromise;
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openDB();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function toStored(shot: CaptureShot): StoredShot {
  return {
    ...shot,
    variants: shot.variants.map(({ file, label, savedLink }) => ({ blob: file, name: file.name, label, savedLink })),
  };
}

function fromStored(stored: StoredShot): CaptureShot {
  return {
    ...stored,
    variants: stored.variants.map(({ blob, name, label, savedLink }) => {
      const file = blob instanceof File ? blob : new File([blob], name, { type: blob.type });
      return { file, label, savedLink, url: URL.createObjectURL(file) };
    }),
  };
}

export async function loadShots() {
  const stored = await run<StoredShot[]>("readonly", (store) => store.getAll() as IDBRequest<StoredShot[]>);
  return stored.sort((a, b) => b.createdAt - a.createdAt).map(fromStored);
}

export const putShot = (shot: CaptureShot) => run("readwrite", (store) => store.put(toStored(shot)));
export const removeShot = (id: string) => run("readwrite", (store) => store.delete(id));
