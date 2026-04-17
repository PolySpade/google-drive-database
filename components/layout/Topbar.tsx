"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

export type ViewMode = "table" | "grid" | "gallery" | "calendar";

interface TopbarProps {
  title: string;
  showViewToggle?: boolean;
  viewMode?: ViewMode;
  viewOptions?: { mode: ViewMode; icon: string; label: string }[];
  onViewModeChange?: (mode: ViewMode) => void;
  onSearch?: (query: string) => void;
  onAdd?: () => void;
  addLabel?: string;
  children?: React.ReactNode;
}

const DEFAULT_VIEW_OPTIONS: { mode: ViewMode; icon: string; label: string }[] = [
  { mode: "table", icon: "☰", label: "Table" },
  { mode: "grid", icon: "▦", label: "Grid" },
  { mode: "gallery", icon: "🖼", label: "Gallery" },
];

export default function Topbar({
  title,
  showViewToggle = false,
  viewMode = "table",
  viewOptions,
  onViewModeChange,
  onSearch,
  onAdd,
  addLabel = "Add record",
  children,
}: TopbarProps) {
  const [search, setSearch] = useState("");

  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
      <h1 className="font-serif text-xl font-semibold text-text">{title}</h1>

      <div className="flex items-center gap-3">
        {children}
        {/* Search */}
        {onSearch && (
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              onSearch(e.target.value);
            }}
            className="bg-bg border border-border rounded-lg px-3 py-1.5 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40 w-52"
          />
        )}

        {/* View toggle */}
        {showViewToggle && onViewModeChange && (
          <div className="flex items-center bg-bg border border-border rounded-lg overflow-hidden">
            {(viewOptions || DEFAULT_VIEW_OPTIONS).map((opt) => (
              <button
                key={opt.mode}
                onClick={() => onViewModeChange(opt.mode)}
                title={opt.label}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === opt.mode
                    ? "bg-accent text-white"
                    : "text-muted hover:text-text"
                }`}
              >
                {opt.icon}
              </button>
            ))}
          </div>
        )}

        {/* Add button */}
        {onAdd && (
          <Button onClick={onAdd} size="sm">
            + {addLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
