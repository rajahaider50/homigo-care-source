// Files (documents, photos, interview videos) stay on this device in IndexedDB, because
// localStorage cannot hold them. If IndexedDB is unavailable they live in memory for the session.
const DB = "homigo-care-files";
const STORE = "blobs";
const memory = new Map<string, Blob>();
export let blobsInMemoryOnly = false;

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") throw new Error("no idb");
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        blobsInMemoryOnly = true;
        resolve(null);
      };
    } catch {
      blobsInMemoryOnly = true;
      resolve(null);
    }
  });
}
function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) {
  return open().then(
    (db) =>
      new Promise<T | undefined>((resolve) => {
        if (!db) return resolve(undefined);
        const r = fn(db.transaction(STORE, mode).objectStore(STORE));
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => resolve(undefined);
      }),
  );
}

export async function putBlob(id: string, file: Blob): Promise<void> {
  memory.set(id, file);
  await tx("readwrite", (s) => s.put(file, id));
}
const urls = new Map<string, string>();
export async function getBlobUrl(id: string): Promise<string | null> {
  if (urls.has(id)) return urls.get(id)!;
  const b = memory.get(id) ?? ((await tx<Blob>("readonly", (s) => s.get(id))) as Blob | undefined);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}
export async function getBlobType(id: string): Promise<string | null> {
  const b = memory.get(id) ?? ((await tx<Blob>("readonly", (s) => s.get(id))) as Blob | undefined);
  return b?.type ?? null;
}
export async function deleteBlob(id: string): Promise<void> {
  memory.delete(id);
  const u = urls.get(id);
  if (u) URL.revokeObjectURL(u);
  urls.delete(id);
  await tx("readwrite", (s) => s.delete(id));
}
export async function clearBlobs(): Promise<void> {
  memory.clear();
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  await tx("readwrite", (s) => s.clear());
}
export const newBlobId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
