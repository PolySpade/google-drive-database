import { BaseRecord, TableFile, TableName, TABLE_NAMES } from "@/types";
import type { DriveClient } from "@/lib/drive/client";
import { loadManifest, updateManifest } from "@/lib/drive/manifest";
import { readJsonFile, writeJsonFile, getFileMetadata } from "@/lib/drive/operations";
import pRetry from "p-retry";

// Server-side write lock per table
const tableLocks = new Map<string, Promise<void>>();

async function withTableLock<T>(
  tableName: string,
  fn: () => Promise<T>
): Promise<T> {
  while (tableLocks.has(tableName)) {
    await tableLocks.get(tableName);
  }

  let resolve: () => void;
  const lockPromise = new Promise<void>((r) => {
    resolve = r;
  });
  tableLocks.set(tableName, lockPromise);

  try {
    return await fn();
  } finally {
    tableLocks.delete(tableName);
    resolve!();
  }
}

function isValidTable(name: string): name is TableName {
  return (TABLE_NAMES as readonly string[]).includes(name);
}

export function validateTableName(name: string): TableName {
  if (!isValidTable(name)) {
    throw new Error(`Invalid table name: ${name}`);
  }
  return name;
}

async function getTableFileId(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string
): Promise<string> {
  const manifest = await loadManifest(drive, rootFolderId);
  const entry = manifest.files[tableName];
  if (!entry) {
    throw new Error(`Table "${tableName}" not found in manifest`);
  }
  return entry.fileId;
}

export async function readTable<T extends BaseRecord>(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string
): Promise<{ records: T[]; version: number; modifiedTime: string }> {
  const fileId = await getTableFileId(drive, rootFolderId, tableName);
  const { data, modifiedTime } = await readJsonFile<TableFile<T>>(drive, fileId);
  return {
    records: data.records,
    version: data.version,
    modifiedTime,
  };
}

export async function checkTableModified(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string,
  cachedModifiedTime: string
): Promise<boolean> {
  const fileId = await getTableFileId(drive, rootFolderId, tableName);
  const { modifiedTime } = await getFileMetadata(drive, fileId);
  return modifiedTime !== cachedModifiedTime;
}

export async function insertRecord<T extends BaseRecord>(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string,
  record: Omit<T, "id" | "created_at" | "updated_at">
): Promise<{ record: T; modifiedTime: string }> {
  return withTableLock(tableName, async () => {
    return pRetry(
      async () => {
        const fileId = await getTableFileId(drive, rootFolderId, tableName);
        const { data } = await readJsonFile<TableFile<T>>(drive, fileId);

        const now = new Date().toISOString();
        const newRecord = {
          ...record,
          id: crypto.randomUUID(),
          created_at: now,
          updated_at: now,
        } as T;

        data.records.push(newRecord);
        data.version += 1;

        const newMt = await writeJsonFile(drive, fileId, data);

        const manifest = await loadManifest(drive, rootFolderId);
        await updateManifest(drive, rootFolderId, {
          files: {
            ...manifest.files,
            [tableName]: { fileId, modifiedTime: newMt },
          },
        });

        return { record: newRecord, modifiedTime: newMt };
      },
      { retries: 3 }
    );
  });
}

export async function updateRecord<T extends BaseRecord>(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string,
  id: string,
  patch: Partial<T>
): Promise<{ record: T; modifiedTime: string }> {
  return withTableLock(tableName, async () => {
    return pRetry(
      async () => {
        const fileId = await getTableFileId(drive, rootFolderId, tableName);
        const { data } = await readJsonFile<TableFile<T>>(drive, fileId);

        const idx = data.records.findIndex((r) => r.id === id);
        if (idx === -1) {
          throw new Error(`Record ${id} not found in ${tableName}`);
        }

        const updated = {
          ...data.records[idx],
          ...patch,
          id,
          updated_at: new Date().toISOString(),
        };
        data.records[idx] = updated;
        data.version += 1;

        const newMt = await writeJsonFile(drive, fileId, data);

        const manifest = await loadManifest(drive, rootFolderId);
        await updateManifest(drive, rootFolderId, {
          files: {
            ...manifest.files,
            [tableName]: { fileId, modifiedTime: newMt },
          },
        });

        return { record: updated, modifiedTime: newMt };
      },
      { retries: 3 }
    );
  });
}

export async function deleteRecord(
  drive: DriveClient,
  rootFolderId: string,
  tableName: string,
  id: string
): Promise<{ modifiedTime: string }> {
  return withTableLock(tableName, async () => {
    return pRetry(
      async () => {
        const fileId = await getTableFileId(drive, rootFolderId, tableName);
        const { data } = await readJsonFile<TableFile<BaseRecord>>(drive, fileId);

        const idx = data.records.findIndex((r) => r.id === id);
        if (idx === -1) {
          throw new Error(`Record ${id} not found in ${tableName}`);
        }

        data.records.splice(idx, 1);
        data.version += 1;

        const newMt = await writeJsonFile(drive, fileId, data);

        const manifest = await loadManifest(drive, rootFolderId);
        await updateManifest(drive, rootFolderId, {
          files: {
            ...manifest.files,
            [tableName]: { fileId, modifiedTime: newMt },
          },
        });

        return { modifiedTime: newMt };
      },
      { retries: 3 }
    );
  });
}
