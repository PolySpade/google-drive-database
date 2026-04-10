"use client";

import { useState, useCallback, useRef } from "react";

const COOKIE_NAME = "luxiumdb-root";

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
}

export function useDrive() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cache created folder IDs so we don't re-create them
  const folderCache = useRef<Map<string, string>>(new Map());

  /**
   * Find or create a subfolder inside a parent folder.
   * Caches results so repeated uploads to the same record don't create duplicates.
   */
  const getOrCreateFolder = useCallback(
    async (parentId: string, folderName: string): Promise<string> => {
      const cacheKey = `${parentId}/${folderName}`;
      const cached = folderCache.current.get(cacheKey);
      if (cached) return cached;

      // Check if folder already exists
      const listRes = await fetch(`/api/drive/files?folderId=${parentId}`);
      if (listRes.ok) {
        const { files } = await listRes.json();
        const existing = files?.find(
          (f: DriveFile) =>
            f.name === folderName &&
            f.mimeType === "application/vnd.google-apps.folder"
        );
        if (existing) {
          folderCache.current.set(cacheKey, existing.id);
          return existing.id;
        }
      }

      // Create the folder
      const createRes = await fetch("/api/drive/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: folderName, parentId }),
      });
      if (!createRes.ok) throw new Error("Failed to create folder");
      const { folderId } = await createRes.json();
      folderCache.current.set(cacheKey, folderId);
      return folderId;
    },
    []
  );

  /**
   * Upload a file to Drive.
   * If recordFolder is provided, creates/finds a subfolder for that record first.
   */
  const uploadFile = useCallback(
    async (
      folderId: string | null,
      file: File,
      recordFolder?: string
    ): Promise<{ fileId: string; thumbnailUrl: string | null }> => {
      let targetFolder = folderId || getCookie(COOKIE_NAME);
      if (!targetFolder) {
        throw new Error("No Drive folder configured. Complete setup first.");
      }

      setUploading(true);
      setError(null);
      try {
        // Create nested subfolders if specified (e.g. "Posts/abc123")
        if (recordFolder) {
          for (const part of recordFolder.split("/").filter(Boolean)) {
            targetFolder = await getOrCreateFolder(targetFolder!, part);
          }
        }

        const formData = new FormData();
        formData.append("file", file);
        formData.append("folderId", targetFolder);

        const res = await fetch("/api/drive/upload", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || `Upload failed (${res.status})`);
        }
        return await res.json();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        setError(msg);
        throw err;
      } finally {
        setUploading(false);
      }
    },
    [getOrCreateFolder]
  );

  const listFiles = useCallback(
    async (folderId: string): Promise<DriveFile[]> => {
      const res = await fetch(`/api/drive/files?folderId=${folderId}`);
      if (!res.ok) throw new Error("Failed to list files");
      const data = await res.json();
      return data.files;
    },
    []
  );

  const deleteFile = useCallback(async (fileId: string): Promise<void> => {
    const res = await fetch(`/api/drive/files?fileId=${fileId}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete file");
  }, []);

  return { uploadFile, getOrCreateFolder, listFiles, deleteFile, uploading, error };
}
