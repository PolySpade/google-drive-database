"use client";

import type { MediaSlot as MediaSlotType } from "@/types";
import MediaSlot from "./MediaSlot";

interface SlotGridProps {
  slots: MediaSlotType[];
  aspectRatio: string;
  gridCols?: string;
  onUpload: (slotKey: string, file: File) => Promise<void>;
  onRemove: (slotKey: string) => void;
  onRenameLabel: (slotKey: string, newLabel: string) => void;
  onAddSlot: () => void;
}

export default function SlotGrid({
  slots,
  aspectRatio,
  gridCols = "grid-cols-3 md:grid-cols-4",
  onUpload,
  onRemove,
  onRenameLabel,
  onAddSlot,
}: SlotGridProps) {
  return (
    <div className={`grid ${gridCols} gap-3`}>
      {slots.map((slot) => (
        <MediaSlot
          key={slot.slot_key}
          slot={slot}
          aspectRatio={aspectRatio}
          onUpload={(file) => onUpload(slot.slot_key, file)}
          onRemove={() => onRemove(slot.slot_key)}
          onRenameLabel={(label) => onRenameLabel(slot.slot_key, label)}
        />
      ))}

      {/* Add slot tile */}
      <button
        onClick={onAddSlot}
        className="rounded-lg border-2 border-dashed border-border hover:border-accent/40 hover:text-accent bg-bg/30 flex items-center justify-center transition-colors text-hint"
        style={{ aspectRatio }}
      >
        <div className="text-center">
          <div className="text-xl">+</div>
          <div className="text-[10px] mt-0.5">Add slot</div>
        </div>
      </button>
    </div>
  );
}
