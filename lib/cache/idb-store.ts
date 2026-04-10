import { openDB, type IDBPDatabase } from "idb";
import type { BaseRecord, CachedTable, Manifest } from "@/types";

const DB_NAME = "luxiumdb";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("tables")) {
          db.createObjectStore("tables");
        }
        if (!db.objectStoreNames.contains("manifest")) {
          db.createObjectStore("manifest");
        }
      },
    });
  }
  return dbPromise;
}

export async function getCachedTable<T extends BaseRecord>(
  name: string
): Promise<CachedTable<T> | null> {
  const db = await getDB();
  return db.get("tables", name) || null;
}

export async function setCachedTable<T extends BaseRecord>(
  name: string,
  data: T[],
  fileId: string,
  modifiedTime: string
): Promise<void> {
  const db = await getDB();
  const entry: CachedTable<T> = {
    fileId,
    modifiedTime,
    data,
    fetchedAt: Date.now(),
  };
  await db.put("tables", entry, name);
}

export async function getCachedManifest(): Promise<Manifest | null> {
  const db = await getDB();
  return db.get("manifest", "manifest") || null;
}

export async function setCachedManifest(manifest: Manifest): Promise<void> {
  const db = await getDB();
  await db.put("manifest", manifest, "manifest");
}

export async function clearCache(): Promise<void> {
  const db = await getDB();
  await db.clear("tables");
  await db.clear("manifest");
}
