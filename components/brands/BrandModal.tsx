"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import type { Brand } from "@/types";

interface BrandModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Partial<Brand>) => Promise<void>;
  brand?: Brand | null;
}

const EMOJI_OPTIONS = [
  "🎮", "🏸", "☕", "✦", "🎯", "🛍️", "💎", "🌿", "🔥", "⚡",
  "🎨", "🏆", "🍜", "📦", "🎵", "🧴", "👟", "🍵",
];

const COLOR_OPTIONS = [
  "#A0622A", "#2A5C45", "#4A3080", "#1A4A7A", "#8B2020",
  "#2A6B5C", "#6B4226", "#3B5998", "#D4A574", "#5C6BC0",
  "#7B8D4E", "#8E4585", "#2E8B57", "#CD853F", "#4682B4",
];

function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function lightenColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * 0.85);
  const lg = Math.round(g + (255 - g) * 0.85);
  const lb = Math.round(b + (255 - b) * 0.85);
  return `#${lr.toString(16).padStart(2, "0")}${lg.toString(16).padStart(2, "0")}${lb.toString(16).padStart(2, "0")}`;
}

export default function BrandModal({
  open,
  onClose,
  onSave,
  brand,
}: BrandModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("✦");
  const [color, setColor] = useState("#2A5C45");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (brand) {
      setName(brand.name);
      setDescription(brand.description || "");
      setIcon(brand.icon);
      setColor(brand.color);
    } else {
      setName("");
      setDescription("");
      setIcon("✦");
      setColor("#2A5C45");
    }
  }, [brand, open]);

  const slug = toSlug(name);
  const colorLight = lightenColor(color);

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        slug,
        description: description.trim() || null,
        icon,
        color,
        color_light: colorLight,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={brand ? "Edit Brand" : "New Brand"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name.trim() || saving}>
            {saving ? "Saving..." : brand ? "Update" : "Create"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Brand name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. GameCove"
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
          />
          {slug && (
            <span className="text-[10px] text-hint mt-1 block font-mono">
              slug: {slug}
            </span>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Description (optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
          />
        </div>

        {/* Icon picker */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Icon
          </label>
          <div className="flex flex-wrap gap-1.5">
            {EMOJI_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => setIcon(emoji)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-colors ${
                  icon === emoji
                    ? "bg-accent/10 border-2 border-accent"
                    : "bg-bg border border-border hover:border-border-mid"
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Color picker */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Color
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-lg transition-transform ${
                  color === c ? "scale-110 ring-2 ring-offset-1 ring-accent" : ""
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Preview */}
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Preview
          </label>
          <div className="flex items-center gap-3 p-3 bg-bg rounded-lg border border-border">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
              style={{ backgroundColor: colorLight, color }}
            >
              {icon}
            </div>
            <div>
              <span className="text-sm font-medium text-text">
                {name || "Brand name"}
              </span>
              <span
                className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{ backgroundColor: colorLight, color }}
              >
                {name || "Brand"}
              </span>
            </div>
          </div>
        </div>

        {/* Drive folder preview */}
        {!brand && name && (
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">
              Drive folder structure
            </label>
            <pre className="text-xs font-mono text-muted bg-bg border border-border rounded-lg p-3 leading-relaxed">
              {`LuxiumDB/
└── ${name}/
    ├── Products/
    │   ├── Square/
    │   ├── Long/
    │   └── Video/
    └── Posts/`}
            </pre>
          </div>
        )}
      </div>
    </Modal>
  );
}
