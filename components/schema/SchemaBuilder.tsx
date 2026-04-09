"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import FieldRow from "./FieldRow";
import { useBrands } from "@/hooks/useBrands";
import { useToast } from "@/components/ui/Toast";
import type { CustomCategory, FieldDefinition } from "@/types";

const EMOJI_OPTIONS = [
  "📋", "📅", "📊", "🎯", "🛍️", "💎", "🌿", "🔥", "⚡",
  "🎨", "🏆", "🍜", "📦", "🎵", "🧴", "👟", "🍵", "📁",
];

interface SchemaBuilderProps {
  open: boolean;
  onClose: () => void;
  existingCategory?: CustomCategory | null;
  onSaved: () => void;
}

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const DEFAULT_FIELD: FieldDefinition = {
  key: "name",
  label: "Name",
  type: "text",
  required: true,
};

export default function SchemaBuilder({
  open,
  onClose,
  existingCategory,
  onSaved,
}: SchemaBuilderProps) {
  const { brands } = useBrands();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [label, setLabel] = useState("");
  const [brandId, setBrandId] = useState("");
  const [icon, setIcon] = useState("📋");
  const [fields, setFields] = useState<FieldDefinition[]>([{ ...DEFAULT_FIELD }]);

  useEffect(() => {
    if (existingCategory) {
      setLabel(existingCategory.label);
      setBrandId(existingCategory.brand_id);
      setIcon(existingCategory.icon);
      setFields(existingCategory.field_schema.length > 0 ? existingCategory.field_schema : [{ ...DEFAULT_FIELD }]);
    } else {
      setLabel("");
      setBrandId("");
      setIcon("📋");
      setFields([{ ...DEFAULT_FIELD }]);
    }
  }, [existingCategory, open]);

  const slug = toSlug(label);
  const brandName = brands.find((b) => b.id === brandId)?.name || "";

  const updateField = (index: number, updated: FieldDefinition) => {
    setFields((prev) => prev.map((f, i) => (i === index ? updated : f)));
  };

  const moveField = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= fields.length) return;
    const next = [...fields];
    [next[index], next[newIndex]] = [next[newIndex], next[index]];
    setFields(next);
  };

  const addField = () => {
    setFields((prev) => [
      ...prev,
      { key: `field_${prev.length + 1}`, label: "", type: "text" as const, required: false },
    ]);
  };

  const deleteField = (index: number) => {
    if (fields.length <= 1) return;
    setFields((prev) => prev.filter((_, i) => i !== index));
  };

  const schemaPreview = JSON.stringify(
    {
      label,
      icon,
      brand: brandName,
      fields: fields.map(({ key, label: l, type, required, options }) => ({
        key,
        label: l,
        type,
        required,
        ...(options && options.length > 0 ? { options } : {}),
      })),
    },
    null,
    2
  );

  const handleSave = async () => {
    if (!label.trim() || !brandId) return;
    setSaving(true);

    try {
      const categoryData = {
        label: label.trim(),
        slug,
        icon,
        brand_id: brandId,
        field_schema: fields,
        drive_folder_id: null as string | null,
      };

      if (existingCategory) {
        const res = await fetch(`/api/data/custom_categories/${existingCategory.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(categoryData),
        });
        if (!res.ok) throw new Error("Failed to update category");
      } else {
        const res = await fetch("/api/data/custom_categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(categoryData),
        });
        if (!res.ok) throw new Error("Failed to create category");
        const { record } = await res.json();

        try {
          const folderRes = await fetch("/api/drive/folders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: label.trim(), parentId: null }),
          });
          if (folderRes.ok) {
            const { folderId } = await folderRes.json();
            await fetch(`/api/data/custom_categories/${record.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ drive_folder_id: folderId }),
            });
          }
        } catch {
          // Drive folder creation failed — non-blocking
        }
      }

      toast(existingCategory ? "Category updated" : "Category created");
      onSaved();
      onClose();
    } catch {
      toast("Failed to save category", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existingCategory ? "Edit Category Schema" : "New Custom Category"}
      width="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!label.trim() || !brandId || saving}>
            {saving ? "Saving..." : existingCategory ? "Update" : "Create"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Category name</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Events"
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
          />
          {slug && <span className="text-[10px] text-hint mt-1 block font-mono">slug: {slug}</span>}
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Brand</label>
          <select
            value={brandId}
            onChange={(e) => setBrandId(e.target.value)}
            className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent/40"
          >
            <option value="">Select brand...</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.icon} {b.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Icon</label>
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

        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Fields</label>
          <div className="space-y-2">
            {fields.map((field, i) => (
              <FieldRow
                key={i}
                field={field}
                index={i}
                total={fields.length}
                onChange={(updated) => updateField(i, updated)}
                onMoveUp={() => moveField(i, -1)}
                onMoveDown={() => moveField(i, 1)}
                onDelete={() => deleteField(i)}
                canDelete={fields.length > 1}
              />
            ))}
          </div>
          <button
            onClick={addField}
            className="mt-2 text-xs text-accent hover:text-accent/80 font-medium"
          >
            + Add field
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted mb-1.5">Schema preview</label>
          <pre className="text-[10px] font-mono text-muted bg-bg border border-border rounded-lg p-3 max-h-40 overflow-y-auto">
            {schemaPreview}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
