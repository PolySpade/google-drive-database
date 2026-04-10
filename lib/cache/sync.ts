import type { BaseRecord } from "@/types";
import { getCachedTable, setCachedTable } from "./idb-store";

export async function syncTable<T extends BaseRecord>(
  tableName: string
): Promise<{ data: T[]; fromCache: boolean }> {
  // Try cache first
  const cached = await getCachedTable<T>(tableName);

  // Fetch from server, passing cached modifiedTime for 304 check
  const headers: HeadersInit = {};
  if (cached) {
    headers["X-Cached-ModifiedTime"] = cached.modifiedTime;
  }

  const res = await fetch(`/api/data/${tableName}?check=true`, { headers });

  if (res.status === 304 && cached) {
    return { data: cached.data, fromCache: true };
  }

  if (!res.ok) {
    // If fetch fails but we have cache, use it
    if (cached) {
      return { data: cached.data, fromCache: true };
    }
    throw new Error(`Failed to fetch ${tableName}: ${res.statusText}`);
  }

  const body = await res.json();
  const { records, modifiedTime, fileId } = body;

  await setCachedTable<T>(tableName, records, fileId, modifiedTime);
  return { data: records, fromCache: false };
}

export async function syncAllTables(
  tableNames: string[]
): Promise<Record<string, unknown[]>> {
  const results = await Promise.allSettled(
    tableNames.map((name) => syncTable(name).then((r) => ({ name, data: r.data })))
  );

  const out: Record<string, unknown[]> = {};
  for (const result of results) {
    if (result.status === "fulfilled") {
      out[result.value.name] = result.value.data;
    }
  }
  return out;
}
