import type { OfflineData } from "@/lib/offline-data";
import type { ExpenseValues } from "@/lib/validation";

/** An expense saved on this phone that the server does not have yet. */
export type UnsentExpense = {
  /** Also its id on the server, so sending it twice cannot make two. */
  id: string;
  userId: string;
  values: ExpenseValues;
  /** Bytes, not a Blob: Safari can lose Blobs kept in IndexedDB. */
  photo: { bytes: ArrayBuffer; type: string } | null;
  /** Set once the photo is uploaded, so a retry does not upload it again. */
  uploadedUrl?: string;
  savedAt: number;
  /** Why the server refused it. The person has to change something. */
  problem?: string;
};

/** What the app knew when it last had internet. */
export type Snapshot = OfflineData & { savedAt: number };

const UNSENT = "unsent";
const SNAPSHOT = "snapshot";
const CHANNEL = "crewledger-unsent";

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("crewledger", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(UNSENT, { keyPath: "id" });
      request.result.createObjectStore(SNAPSHOT);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Resolves once the change is really on the phone. */
async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openStore();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(store, mode);
      const request = work(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

function announceChange() {
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage(null);
  channel.close();
}

/** Calls back after every change, also from other tabs. */
export function onUnsentChange(callback: () => void) {
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = callback;
  return () => channel.close();
}

/** Oldest first. Other people may use this phone, so only the person's own. */
export async function listUnsent(userId: string): Promise<UnsentExpense[]> {
  const all: UnsentExpense[] = await run(UNSENT, "readonly", (store) =>
    store.getAll(),
  );
  return all
    .filter((item) => item.userId === userId)
    .sort((a, b) => a.savedAt - b.savedAt);
}

export async function getUnsent(
  id: string,
): Promise<UnsentExpense | undefined> {
  return run(UNSENT, "readonly", (store) => store.get(id));
}

export async function putUnsent(item: UnsentExpense) {
  await run(UNSENT, "readwrite", (store) => store.put(item));
  announceChange();
}

export async function deleteUnsent(id: string) {
  await run(UNSENT, "readwrite", (store) => store.delete(id));
  announceChange();
}

/** One at a time: nobody edits an expense while it is being sent. */
export function unsentLock(id: string) {
  return `crewledger-unsent-${id}`;
}

export async function readSnapshot(): Promise<Snapshot | undefined> {
  return run(SNAPSHOT, "readonly", (store) => store.get("latest"));
}

export async function writeSnapshot(data: OfflineData) {
  const snapshot: Snapshot = { ...data, savedAt: Date.now() };
  await run(SNAPSHOT, "readwrite", (store) => store.put(snapshot, "latest"));
}

export async function clearSnapshot() {
  await run(SNAPSHOT, "readwrite", (store) => store.delete("latest"));
}
