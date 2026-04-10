"use client";

import type { Brand } from "@/types";
import { useState } from "react";

interface BrandCardProps {
  brand: Brand;
  productCount: number;
  postCount: number;
  taskCount: number;
  isDefault: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onCreateDriveFolder: () => void;
}

export default function BrandCard({
  brand,
  productCount,
  postCount,
  taskCount,
  isDefault,
  onEdit,
  onDelete,
  onCreateDriveFolder,
}: BrandCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="bg-surface border border-border rounded-xl p-4 flex items-center gap-4 transition-colors hover:border-border-mid"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Color swatch + icon */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0"
        style={{ backgroundColor: brand.color_light, color: brand.color }}
      >
        {brand.icon}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-text">{brand.name}</span>
          <span className="text-[10px] font-mono text-hint">{brand.slug}</span>
        </div>
        {brand.description && (
          <p className="text-xs text-muted mt-0.5 truncate">
            {brand.description}
          </p>
        )}
        <div className="flex items-center gap-3 mt-1.5 text-[10px] text-hint">
          <span>{productCount} products</span>
          <span>{postCount} posts</span>
          <span>{taskCount} tasks</span>
        </div>
      </div>

      {/* Drive status */}
      <div className="shrink-0">
        {brand.drive_created ? (
          <span className="flex items-center gap-1.5 text-xs text-accent">
            <span className="w-2 h-2 rounded-full bg-accent" />
            Drive folder
          </span>
        ) : (
          <button
            onClick={onCreateDriveFolder}
            className="text-xs text-muted hover:text-accent transition-colors"
          >
            Create Drive folder
          </button>
        )}
      </div>

      {/* Actions */}
      <div
        className={`flex items-center gap-1 transition-opacity ${
          hovered ? "opacity-100" : "opacity-0"
        }`}
      >
        <button
          onClick={onEdit}
          className="text-hint hover:text-text transition-colors p-1"
          title="Edit"
        >
          ✎
        </button>
        <button
          onClick={onDelete}
          disabled={isDefault}
          className="text-hint hover:text-red transition-colors p-1 disabled:opacity-30 disabled:cursor-not-allowed"
          title={isDefault ? "Cannot delete default brand" : "Delete"}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
