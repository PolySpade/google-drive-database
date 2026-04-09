"use client";

import { useState, useEffect, useCallback } from "react";
import Topbar from "@/components/layout/Topbar";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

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

export default function DriveBrowserPage() {
  const { toast } = useToast();
  const [folders, setFolders] = useState<FolderSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [detected, setDetected] = useState<DetectedSchema[]>([]);

  const loadFolders = useCallback(async () => {
    setLoading(true);
    try {
      const brandsRes = await fetch("/api/data/brands");
      if (!brandsRes.ok) return;
      const { records: brands } = await brandsRes.json();

      const sections: FolderSection[] = [];

      for (const brand of brands) {
        if (!brand.drive_folder_id) continue;

        const subRes = await fetch(
          `/api/drive/files?folderId=${brand.drive_folder_id}`
        );
        if (!subRes.ok) continue;
        const { files: brandContents } = await subRes.json();

        const directFiles = brandContents.filter(
          (f: DriveFile) =>
            f.mimeType !== "application/vnd.google-apps.folder"
        );
        if (directFiles.length > 0) {
          sections.push({
            path: brand.name,
            folderId: brand.drive_folder_id,
            files: directFiles,
          });
        }

        const subfolders = brandContents.filter(
          (f: DriveFile) =>
            f.mimeType === "application/vnd.google-apps.folder"
        );

        for (const sub of subfolders) {
          const subFilesRes = await fetch(
            `/api/drive/files?folderId=${sub.id}`
          );
          if (!subFilesRes.ok) continue;
          const { files: subFiles } = await subFilesRes.json();

          const nonFolderFiles = subFiles.filter(
            (f: DriveFile) =>
              f.mimeType !== "application/vnd.google-apps.folder"
          );
          const nestedFolders = subFiles.filter(
            (f: DriveFile) =>
              f.mimeType === "application/vnd.google-apps.folder"
          );

          if (nonFolderFiles.length > 0) {
            sections.push({
              path: `${brand.name} / ${sub.name}`,
              folderId: sub.id,
              files: nonFolderFiles,
            });
          }

          for (const nested of nestedFolders) {
            const nestedRes = await fetch(
              `/api/drive/files?folderId=${nested.id}`
            );
            if (!nestedRes.ok) continue;
            const { files: nestedFiles } = await nestedRes.json();
            const nestedNonFolder = nestedFiles.filter(
              (f: DriveFile) =>
                f.mimeType !== "application/vnd.google-apps.folder"
            );
            if (nestedNonFolder.length > 0) {
              sections.push({
                path: `${brand.name} / ${sub.name} / ${nested.name}`,
                folderId: nested.id,
                files: nestedNonFolder,
              });
            }
          }
        }
      }

      setFolders(sections);
    } catch {
      toast("Failed to load Drive folders", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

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
              [Auto-detected] Found {d.icon} {d.label} schema in{" "}
              {d.path} &mdash; added to sidebar.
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
            Loading Drive folders...
          </div>
        ) : folders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📁</div>
            <p className="text-sm text-muted">
              No files found in Drive folders.
            </p>
            <p className="text-xs text-hint mt-1">
              Create brands with Drive folders first, then upload files.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {folders.map((section) => (
              <div
                key={section.path}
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
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
