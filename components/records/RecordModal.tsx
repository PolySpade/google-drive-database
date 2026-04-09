"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import type { Brand } from "@/types";

export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "date" | "email" | "url" | "textarea" | "badge";
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

interface RecordModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Record<string, unknown>) => Promise<void>;
  title: string;
  fields: FieldDef[];
  brands?: Brand[];
  initialData?: Record<string, unknown> | null;
}

export default function RecordModal({
  open,
  onClose,
  onSave,
  title,
  fields,
  brands,
  initialData,
}: RecordModalProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      const defaults: Record<string, unknown> = {};
      for (const field of fields) {
        defaults[field.key] = field.type === "number" ? 0 : "";
      }
      setFormData(defaults);
    }
  }, [initialData, fields, open]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(formData);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const setValue = (key: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : initialData ? "Update" : "Create"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label className="block text-xs font-medium text-muted mb-1.5">
              {field.label}
              {field.required && <span className="text-red ml-0.5">*</span>}
            </label>

            {field.type === "select" || field.type === "badge" ? (
              <select
                value={String(formData[field.key] || "")}
                onChange={(e) => setValue(field.key, e.target.value)}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent/40"
              >
                <option value="">Select...</option>
                {field.key === "brand_id" && brands
                  ? brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.icon} {b.name}
                      </option>
                    ))
                  : field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                value={String(formData[field.key] || "")}
                onChange={(e) => setValue(field.key, e.target.value)}
                placeholder={field.placeholder}
                rows={3}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40 resize-none"
              />
            ) : (
              <input
                type={field.type}
                value={
                  field.type === "number"
                    ? (formData[field.key] as number) || ""
                    : String(formData[field.key] || "")
                }
                onChange={(e) =>
                  setValue(
                    field.key,
                    field.type === "number"
                      ? parseFloat(e.target.value) || 0
                      : e.target.value
                  )
                }
                placeholder={field.placeholder}
                className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
              />
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
