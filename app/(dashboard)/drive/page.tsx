"use client";

import { useState, useEffect, useCallback } from "react";
import Topbar from "@/components/layout/Topbar";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useRootFolder } from "@/hooks/useRootFolder";

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink?: string;
}

interface FolderSection {
  path: string;
  folderId: string;
  files: DriveFile[];
}

interface DetectedSchema {
  label: string;
  icon: string;
  brand: string;
  path: string;
}

function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith("image/")) return "🖼";
  if (mimeType.startsWith("video/")) return "🎬";
  return "📄";
}

const FOLDER_MIME = "application/vnd.google-apps.folder";

const PROTECTED_FILES = new Set([
  "_manifest.json",
  "brands.json",
  "products.json",
  "posts.json",
  "suppliers.json",
  "tasks.json",
  "custom_categories.json",
  "custom_records.json",
  "_schema.json",
  "records.json",
]);

function isProtectedFile(fileName: string, folderPath: string): boolean {
  if (PROTECTED_FILES.has(fileName)) return true;
  if (folderPath === "Root" || folderPath === "_data") return true;
  return false;
}

async function listFolder(folderId: string): Promise<DriveFile[]> {
  const res = await fetch(`/api/drive/files?folderId=${folderId}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.files || [];
}

/**
 * Recursively walk a folder tree up to maxDepth, collecting file sections.
 */
async function walkFolder(
  folderId: string,
  pathPrefix: string,
  sections: FolderSection[],
  depth: number,
  maxDepth: number
): Promise<void> {
  const contents = await listFolder(folderId);

  const files = contents.filter((f) => f.mimeType !== FOLDER_MIME);
  const folders = contents.filter((f) => f.mimeType === FOLDER_MIME);

  if (files.length > 0) {
    sections.push({ path: pathPrefix || "Root", folderId, files });
  }

  if (depth < maxDepth) {
    for (const folder of folders) {
      const subPath = pathPrefix
        ? `${pathPrefix} / ${folder.name}`
        : folder.name;
      await walkFolder(folder.id, subPath, sections, depth + 1, maxDepth);
    }
  }
}

export default function DriveBrowserPage() {
  const { toast } = useToast();
  const { rootFolderId } = useRootFolder();
  const [folders, setFolders] = useState<FolderSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [detected, setDetected] = useState<DetectedSchema[]>([]);

  const loadFolders = useCallback(async () => {
    if (!rootFolderId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const sections: FolderSection[] = [];
      // Walk the entire LuxiumDB folder tree, 4 levels deep
      await walkFolder(rootFolderId, "", sections, 0, 4);
      setFolders(sections);
    } catch {
      toast("Failed to load Drive folders", "error");
    } finally {
      setLoading(false);
    }
  }, [rootFolderId, toast]);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/drive/sync", { method: "POST" });
      if (!res.ok) throw new Error("Sync failed");
      const data = await res.json();
      if (data.detected && data.detected.length > 0) {
        setDetected(data.detected);
      } else {
        toast("No new schemas detected");
      }
      await loadFolders();
    } catch {
      toast("Sync failed", "error");
    } finally {
      setSyncing(false);
    }
  };

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast("Link copied");
  };

  const dismissDetection = (index: number) => {
    setDetected((prev) => prev.filter((_, i) => i !== index));
  };

  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDeleteFile = async (
    fileId: string,
    fileName: string,
    folderPath: string
  ) => {
    if (!confirm(`Delete "${fileName}" from ${folderPath}? This will also unlink it from any records.`)) {
      return;
    }

    setDeleting(fileId);
    try {
      // Delete from Drive
      const res = await fetch(`/api/drive/files?fileId=${fileId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");

      // Unlink from any product/post records that reference this file
      await fetch("/api/drive/unlink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      });

      // Remove from local state
      setFolders((prev) =>
        prev
          .map((section) => ({
            ...section,
            files: section.files.filter((f) => f.id !== fileId),
          }))
          .filter((section) => section.files.length > 0)
      );

      toast(`Deleted ${fileName}`);
    } catch {
      toast("Failed to delete file", "error");
    } finally {
      setDeleting(null);
    }
  };

  const totalFiles = folders.reduce((sum, s) => sum + s.files.length, 0);

  return (
    <>
      <Topbar title="Drive Browser">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleSync}
          disabled={syncing}
        >
          {syncing ? "Syncing..." : "Sync Drive"}
        </Button>
      </Topbar>

      <div className="px-6 py-4">
        {detected.map((d, i) => (
          <div
            key={i}
            className="flex items-center justify-between p-3 mb-2 bg-accent-light border border-accent/20 rounded-lg text-sm"
          >
            <span className="text-accent">
              [Auto-detected] Found {d.icon} {d.label} schema in {d.path}{" "}
              &mdash; added to sidebar.
            </span>
            <button
              onClick={() => dismissDetection(i)}
              className="text-accent hover:text-accent/70 ml-2"
            >
              ✕
            </button>
          </div>
        ))}

        {loading ? (
          <div className="text-center py-12 text-muted text-sm animate-pulse">
            Scanning Drive folders...
          </div>
        ) : folders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📁</div>
            <p className="text-sm text-muted">No files found in Drive.</p>
            <p className="text-xs text-hint mt-1">
              Upload media via the product or post media managers, or add files
              directly to your LuxiumDB folder in Google Drive.
            </p>
          </div>
        ) : (
          <>
            <div className="text-xs text-muted mb-4">
              {folders.length} folders &middot; {totalFiles} files
            </div>
            <div className="space-y-4">
              {folders.map((section) => (
                <div
                  key={section.path + section.folderId}
                  className="bg-surface border border-border rounded-xl overflow-hidden"
                >
                  <div className="flex items-center justify-between px-4 py-3 bg-bg/50 border-b border-border">
                    <span className="text-sm font-medium text-text">
                      {section.path}
                    </span>
                    <span className="text-[10px] text-hint">
                      {section.files.length} files
                    </span>
                  </div>
                  <div className="divide-y divide-border/50">
                    {section.files.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center gap-3 px-4 py-2 hover:bg-bg/30 transition-colors"
                      >
                        <span className="text-sm">
                          {getFileIcon(file.mimeType)}
                        </span>
                        <span className="text-sm text-text flex-1 truncate">
                          {file.name}
                        </span>
                        {file.webViewLink && (
                          <button
                            onClick={() => copyLink(file.webViewLink!)}
                            className="text-hint hover:text-accent text-xs transition-colors"
                            title="Copy link"
                          >
                            ⎘
                          </button>
                        )}
                        {!isProtectedFile(file.name, section.path) && (
                          <button
                            onClick={() => handleDeleteFile(file.id, file.name, section.path)}
                            disabled={deleting === file.id}
                            className="text-hint hover:text-red text-xs transition-colors disabled:opacity-50"
                            title="Delete file"
                          >
                            {deleting === file.id ? "..." : "✕"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
