"use client";

import { useState, useEffect } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import type { Brand } from "@/types";

export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "multi-select" | "date" | "datetime" | "email" | "url" | "textarea" | "badge";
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
        defaults[field.key] = field.type === "number" ? 0 : field.type === "multi-select" ? [] : "";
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

            {field.type === "multi-select" ? (
              <div className="flex flex-wrap gap-1.5">
                {field.options?.map((opt) => {
                  const selected = Array.isArray(formData[field.key])
                    ? (formData[field.key] as string[]).includes(opt)
                    : false;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const current = Array.isArray(formData[field.key])
                          ? (formData[field.key] as string[])
                          : [];
                        setValue(
                          field.key,
                          selected
                            ? current.filter((v) => v !== opt)
                            : [...current, opt]
                        );
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                        selected
                          ? "bg-accent text-white border-accent"
                          : "bg-bg text-muted border-border hover:border-border-mid hover:text-text"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : field.type === "select" || field.type === "badge" ? (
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
            ) : field.type === "datetime" ? (
              <div className="flex gap-2">
                <input
                  type="date"
                  value={String(formData[field.key] || "").split("T")[0] || ""}
                  onChange={(e) => {
                    const time = String(formData[field.key] || "").split("T")[1] || "12:00";
                    setValue(field.key, e.target.value ? `${e.target.value}T${time}` : "");
                  }}
                  className="flex-1 bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent/40"
                />
                <input
                  type="time"
                  value={String(formData[field.key] || "").split("T")[1] || "12:00"}
                  onChange={(e) => {
                    const date = String(formData[field.key] || "").split("T")[0] || "";
                    if (date) setValue(field.key, `${date}T${e.target.value}`);
                  }}
                  className="w-32 bg-bg border border-border rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-accent/40"
                />
              </div>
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
