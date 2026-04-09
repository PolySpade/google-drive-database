"use client";

import type { FieldDefinition } from "@/types";

const FIELD_TYPES: FieldDefinition["type"][] = [
  "text", "number", "select", "date", "email", "url", "textarea", "badge",
];

interface FieldRowProps {
  field: FieldDefinition;
  index: number;
  total: number;
  onChange: (updated: FieldDefinition) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  canDelete: boolean;
}

export default function FieldRow({
  field,
  index,
  total,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  canDelete,
}: FieldRowProps) {
  const cycleType = () => {
    const currentIdx = FIELD_TYPES.indexOf(field.type);
    const nextIdx = (currentIdx + 1) % FIELD_TYPES.length;
    onChange({ ...field, type: FIELD_TYPES[nextIdx], options: undefined });
  };

  const needsOptions = field.type === "select" || field.type === "badge";

  return (
    <div className="border border-border rounded-lg p-3 bg-surface">
      <div className="flex items-center gap-2">
        {/* Reorder arrows */}
        <div className="flex flex-col gap-0.5">
          <button
            onClick={onMoveUp}
            disabled={index === 0}
            className="text-[10px] text-hint hover:text-text disabled:opacity-30 leading-none"
            title="Move up"
          >
            ▲
          </button>
          <button
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="text-[10px] text-hint hover:text-text disabled:opacity-30 leading-none"
            title="Move down"
          >
            ▼
          </button>
        </div>

        {/* Label input */}
        <input
          type="text"
          value={field.label}
          onChange={(e) => onChange({ ...field, label: e.target.value, key: toKey(e.target.value) })}
          placeholder="Field label"
          className="flex-1 bg-bg border border-border rounded-md px-2.5 py-1.5 text-sm text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
        />

        {/* Type pill */}
        <button
          onClick={cycleType}
          className="px-2.5 py-1.5 rounded-md text-[10px] font-medium bg-accent-light text-accent border border-accent/20 hover:bg-accent/10 transition-colors whitespace-nowrap"
          title="Click to cycle field type"
        >
          {field.type}
        </button>

        {/* Required toggle */}
        <button
          onClick={() => onChange({ ...field, required: !field.required })}
          className={`px-2 py-1.5 rounded-md text-[10px] font-medium border transition-colors ${
            field.required
              ? "bg-red-light text-red border-red/20"
              : "bg-bg text-hint border-border"
          }`}
          title={field.required ? "Required" : "Optional"}
        >
          {field.required ? "required" : "optional"}
        </button>

        {/* Delete */}
        <button
          onClick={onDelete}
          disabled={!canDelete}
          className="text-hint hover:text-red transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-sm"
          title={canDelete ? "Delete field" : "Cannot delete the first field"}
        >
          ✕
        </button>
      </div>

      {/* Options row for select/badge */}
      {needsOptions && (
        <div className="mt-2 ml-7">
          <input
            type="text"
            value={(field.options || []).join(", ")}
            onChange={(e) =>
              onChange({
                ...field,
                options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
              })
            }
            placeholder="Option 1, Option 2, Option 3"
            className="w-full bg-bg border border-border rounded-md px-2.5 py-1.5 text-xs text-text placeholder:text-hint focus:outline-none focus:border-accent/40"
          />
          <span className="text-[10px] text-hint mt-0.5 block">
            Comma-separated options
          </span>
        </div>
      )}
    </div>
  );
}

function toKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
