"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";

interface DriveFolder {
  id: string;
  name: string;
  hasManifest: boolean;
}

interface SetupScreenProps {
  onComplete: (rootFolderId: string) => void;
}

export default function SetupScreen({ onComplete }: SetupScreenProps) {
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState("LuxiumDB");
  const [mode, setMode] = useState<"choose" | "create">("choose");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadFolders();
  }, []);

  async function loadFolders() {
    setLoading(true);
    try {
      const res = await fetch("/api/setup");
      if (!res.ok) throw new Error("Failed to load folders");
      const data = await res.json();
      setFolders(data.folders);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load folders");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!newFolderName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name: newFolderName.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create folder");
      }
      const data = await res.json();
      onComplete(data.rootFolderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setCreating(false);
    }
  }

  async function handleSelect(folderId: string) {
    setSelecting(folderId);
    setError(null);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "select", folderId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to select folder");
      }
      const data = await res.json();
      onComplete(data.rootFolderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
    } finally {
      setSelecting(null);
    }
  }

  const existingLuxiumFolders = folders.filter((f) => f.hasManifest);
  const otherFolders = folders.filter((f) => !f.hasManifest);

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="bg-surface border border-border rounded-2xl shadow-sm max-w-lg w-full">
        {/* Header */}
        <div className="px-8 pt-8 pb-4 text-center border-b border-border">
          <div className="text-3xl mb-2">✦</div>
          <h1 className="font-serif text-2xl font-semibold text-text">
            Welcome to Luxium DB
          </h1>
          <p className="text-sm text-muted mt-1">
            Choose where to store your data in Google Drive
          </p>
        </div>

        <div className="p-8">
          {loading ? (
            <div className="text-center py-8">
              <div className="text-muted text-sm animate-pulse">
                Loading your Drive folders...
              </div>
            </div>
          ) : (
            <>
              {/* Existing LuxiumDB folders */}
              {existingLuxiumFolders.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-hint mb-3">
                    Existing Luxium DB folders
                  </h3>
                  <div className="space-y-2">
                    {existingLuxiumFolders.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => handleSelect(f.id)}
                        disabled={selecting === f.id}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-accent/30 bg-accent-light/50 hover:bg-accent-light transition-colors text-left"
                      >
                        <span className="text-lg">📁</span>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-text">
                            {f.name}
                          </div>
                          <div className="text-[10px] text-accent">
                            Has existing data — click to continue
                          </div>
                        </div>
                        {selecting === f.id ? (
                          <span className="text-xs text-accent animate-pulse">
                            Connecting...
                          </span>
                        ) : (
                          <span className="text-accent text-sm">→</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mode toggle */}
              <div className="flex items-center gap-2 mb-4">
                <button
                  onClick={() => setMode("create")}
                  className={`flex-1 text-center py-2 rounded-lg text-xs font-medium transition-colors ${
                    mode === "create"
                      ? "bg-accent text-white"
                      : "bg-bg text-muted hover:text-text"
                  }`}
                >
                  Create new folder
                </button>
                <button
                  onClick={() => setMode("choose")}
                  className={`flex-1 text-center py-2 rounded-lg text-xs font-medium transition-colors ${
                    mode === "choose"
                      ? "bg-accent text-white"
                      : "bg-bg text-muted hover:text-text"
                  }`}
                >
                  Use existing folder
                </button>
              </div>

              {mode === "create" ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">
                      Folder name
                    </label>
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="LuxiumDB"
                      className="w-full bg-bg border border-border rounded-lg px-3 py-2.5 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
                    />
                  </div>

                  {/* Preview */}
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1.5">
                      This will create in your Google Drive
                    </label>
                    <pre className="text-xs font-mono text-muted bg-bg border border-border rounded-lg p-3 leading-relaxed">
                      {`My Drive/
└── ${newFolderName || "LuxiumDB"}/
    ├── _data/
    │   ├── brands.json
    │   ├── products.json
    │   ├── posts.json
    │   ├── suppliers.json
    │   ├── tasks.json
    │   └── custom_categories.json
    ├── _shared/
    └── _manifest.json`}
                    </pre>
                  </div>

                  <Button
                    onClick={handleCreate}
                    disabled={creating || !newFolderName.trim()}
                    className="w-full"
                    size="lg"
                  >
                    {creating
                      ? "Creating folder & initializing..."
                      : `Create "${newFolderName}" and start`}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {otherFolders.length === 0 ? (
                    <div className="text-center py-6 text-sm text-muted">
                      No other folders in your Drive root.
                      <br />
                      <button
                        onClick={() => setMode("create")}
                        className="text-accent hover:underline mt-1 inline-block"
                      >
                        Create a new one instead
                      </button>
                    </div>
                  ) : (
                    otherFolders.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => handleSelect(f.id)}
                        disabled={!!selecting}
                        className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:border-border-mid transition-colors text-left"
                      >
                        <span className="text-lg">📁</span>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-text">
                            {f.name}
                          </div>
                        </div>
                        {selecting === f.id ? (
                          <span className="text-xs text-accent animate-pulse">
                            Setting up...
                          </span>
                        ) : (
                          <span className="text-hint text-sm">Select</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}

              {error && (
                <div className="mt-4 p-3 bg-red-light border border-red/20 rounded-lg text-xs text-red">
                  {error}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
