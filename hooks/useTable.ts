"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { BaseRecord } from "@/types";
import { getCachedTable, setCachedTable } from "@/lib/cache/idb-store";

interface UseTableReturn<T extends BaseRecord> {
  data: T[];
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  mutate: (optimisticData: T[]) => void;
  refresh: () => Promise<void>;
  addRecord: (record: Omit<T, "id" | "created_at" | "updated_at">) => Promise<T>;
  updateRecord: (id: string, patch: Partial<T>) => Promise<T>;
  deleteRecord: (id: string) => Promise<void>;
}

export function useTable<T extends BaseRecord>(
  tableName: string
): UseTableReturn<T> {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prevDataRef = useRef<T[]>([]);

  const fetchFromServer = useCallback(async () => {
    setIsSyncing(true);
    try {
      const cached = await getCachedTable<T>(tableName);
      const headers: HeadersInit = {};
      if (cached) {
        headers["X-Cached-ModifiedTime"] = cached.modifiedTime;
      }

      const res = await fetch(`/api/data/${tableName}?check=true`, { headers });

      if (res.status === 304) {
        setIsSyncing(false);
        return;
      }

      if (!res.ok) throw new Error(`Failed to fetch ${tableName}`);

      const body = await res.json();
      await setCachedTable<T>(tableName, body.records, body.fileId, body.modifiedTime);
      setData(body.records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setIsSyncing(false);
    }
  }, [tableName]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      // Load from cache first
      const cached = await getCachedTable<T>(tableName);
      if (cached && mounted) {
        setData(cached.data);
        setIsLoading(false);
      }

      // Then sync from server
      if (mounted) {
        await fetchFromServer();
        setIsLoading(false);
      }
    }

    init();
    return () => { mounted = false; };
  }, [tableName, fetchFromServer]);

  const mutate = useCallback((optimisticData: T[]) => {
    setData(optimisticData);
  }, []);

  const refresh = useCallback(async () => {
    await fetchFromServer();
  }, [fetchFromServer]);

  const addRecord = useCallback(
    async (record: Omit<T, "id" | "created_at" | "updated_at">): Promise<T> => {
      prevDataRef.current = data;
      const tempId = crypto.randomUUID();
      const now = new Date().toISOString();
      const optimistic = {
        ...record,
        id: tempId,
        created_at: now,
        updated_at: now,
      } as T;
      setData((prev) => [...prev, optimistic]);

      try {
        const res = await fetch(`/api/data/${tableName}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        });

        if (!res.ok) throw new Error("Failed to create record");

        const { record: created, modifiedTime, fileId } = await res.json();

        setData((prev) =>
          prev.map((r) => (r.id === tempId ? created : r))
        );

        const allRecords = data.map((r) => (r.id === tempId ? created : r));
        allRecords.push(created);
        await setCachedTable<T>(tableName, [...data.filter(r => r.id !== tempId), created], fileId, modifiedTime);

        return created;
      } catch {
        setData(prevDataRef.current);
        throw new Error("Failed to create record");
      }
    },
    [data, tableName]
  );

  const updateRecord = useCallback(
    async (id: string, patch: Partial<T>): Promise<T> => {
      prevDataRef.current = data;
      setData((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, ...patch, updated_at: new Date().toISOString() } : r
        )
      );

      try {
        const res = await fetch(`/api/data/${tableName}/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });

        if (!res.ok) throw new Error("Failed to update record");

        const { record: updated } = await res.json();
        setData((prev) => prev.map((r) => (r.id === id ? updated : r)));
        return updated;
      } catch {
        setData(prevDataRef.current);
        throw new Error("Failed to update record");
      }
    },
    [data, tableName]
  );

  const deleteRecord = useCallback(
    async (id: string): Promise<void> => {
      prevDataRef.current = data;
      setData((prev) => prev.filter((r) => r.id !== id));

      try {
        const res = await fetch(`/api/data/${tableName}/${id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Failed to delete record");
      } catch {
        setData(prevDataRef.current);
        throw new Error("Failed to delete record");
      }
    },
    [data, tableName]
  );

  return {
    data,
    isLoading,
    isSyncing,
    error,
    mutate,
    refresh,
    addRecord,
    updateRecord,
    deleteRecord,
  };
}
