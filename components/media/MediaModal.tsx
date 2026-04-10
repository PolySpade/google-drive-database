"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import SlotGrid from "./SlotGrid";
import { useDrive } from "@/hooks/useDrive";
import { useBrands } from "@/hooks/useBrands";
import type { Product, MediaSlot, MediaSlotConfig } from "@/types";

type TabKey = "square" | "long" | "video" | "guide";

interface MediaModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  onUpdateProduct: (patch: Partial<Product>) => void;
}

export default function MediaModal({
  open,
  onClose,
  product,
  onUpdateProduct,
}: MediaModalProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("square");
  const { uploadFile, getOrCreateFolder, deleteFile, error: driveError } = useDrive();
  const { getBrandById } = useBrands();
  const [config, setConfig] = useState<MediaSlotConfig>(
    product.media_config || { square: [], long: [], video: [] }
  );

  const brand = getBrandById(product.brand_id);

  const tabs: { key: TabKey; label: string; aspectRatio: string }[] = [
    { key: "square", label: "1×1 Square", aspectRatio: "1/1" },
    { key: "long", label: "Long / Banner", aspectRatio: "3/1" },
    { key: "video", label: "Video", aspectRatio: "9/16" },
    { key: "guide", label: "Guide", aspectRatio: "" },
  ];

  const totalSlots =
    config.square.length + config.long.length + config.video.length;
  const filledSlots =
    config.square.filter((s) => s.drive_file_id).length +
    config.long.filter((s) => s.drive_file_id).length +
    config.video.filter((s) => s.drive_file_id).length;

  const progress = totalSlots > 0 ? (filledSlots / totalSlots) * 100 : 0;

  const updateSlots = (
    category: "square" | "long" | "video",
    updater: (slots: MediaSlot[]) => MediaSlot[]
  ) => {
    setConfig((prev) => ({
      ...prev,
      [category]: updater(prev[category]),
    }));
  };

  const handleUpload = async (
    category: "square" | "long" | "video",
    slotKey: string,
    file: File
  ) => {
    const folderId = brand?.drive_folder_id || null;
    const categoryName = category === "square" ? "Square" : category === "long" ? "Long" : "Video";

    try {
      // Create nested folder: {Brand}/Products/{Category}/{SKU}/
      let targetFolder = folderId;
      for (const folder of ["Products", categoryName, product.sku]) {
        const parent = targetFolder;
        if (!parent) break;
        targetFolder = await getOrCreateFolder(parent, folder);
      }

      const result = await uploadFile(targetFolder, file);
      updateSlots(category, (slots) =>
        slots.map((s) =>
          s.slot_key === slotKey
            ? {
                ...s,
                drive_file_id: result.fileId,
                drive_file_name: file.name,
                drive_thumb_url: result.thumbnailUrl,
              }
            : s
        )
      );
    } catch {
      // Handle error
    }
  };

  const handleRemove = async (
    category: "square" | "long" | "video",
    slotKey: string
  ) => {
    const slot = config[category].find((s) => s.slot_key === slotKey);
    const fileId = slot?.drive_file_id;

    // Clear the reference immediately
    updateSlots(category, (slots) =>
      slots.map((s) =>
        s.slot_key === slotKey
          ? {
              ...s,
              drive_file_id: null,
              drive_file_name: null,
              drive_thumb_url: null,
            }
          : s
      )
    );

    // Delete from Drive in the background
    if (fileId) {
      try {
        await deleteFile(fileId);
      } catch {
        // Non-blocking — file stays in Drive if delete fails
      }
    }
  };

  const handleRenameLabel = (
    category: "square" | "long" | "video",
    slotKey: string,
    newLabel: string
  ) => {
    updateSlots(category, (slots) =>
      slots.map((s) =>
        s.slot_key === slotKey ? { ...s, slot_label: newLabel } : s
      )
    );
  };

  const handleAddSlot = (category: "square" | "long" | "video") => {
    const existing = config[category];
    const newSlot: MediaSlot = {
      slot_key: `custom_${Date.now()}`,
      slot_label: `Custom slot ${existing.length + 1}`,
      slot_hint: null,
      is_required: false,
      drive_file_id: null,
      drive_file_name: null,
      drive_thumb_url: null,
      sort_order: existing.length,
    };
    updateSlots(category, (slots) => [...slots, newSlot]);
  };

  const handleSave = () => {
    onUpdateProduct({ media_config: config });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Media — ${product.name}`}
      width="max-w-4xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save changes</Button>
        </>
      }
    >
      {/* Tab strip with progress */}
      <div className="flex items-center gap-1 mb-4 border-b border-border pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-accent text-white"
                : "text-muted hover:text-text hover:bg-bg"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-bg rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[10px] text-muted">
            {filledSlots}/{totalSlots}
          </span>
        </div>
      </div>

      {driveError && (
        <div className="mb-4 p-3 bg-red-light border border-red/20 rounded-lg text-xs text-red">
          {driveError}
        </div>
      )}

      {/* Tab content */}
      {activeTab === "square" && (
        <SlotGrid
          slots={config.square}
          aspectRatio="1/1"
          onUpload={(key, file) => handleUpload("square", key, file)}
          onRemove={(key) => handleRemove("square", key)}
          onRenameLabel={(key, label) =>
            handleRenameLabel("square", key, label)
          }
          onAddSlot={() => handleAddSlot("square")}
        />
      )}

      {activeTab === "long" && (
        <SlotGrid
          slots={config.long}
          aspectRatio="3/1"
          gridCols="grid-cols-2 md:grid-cols-3"
          onUpload={(key, file) => handleUpload("long", key, file)}
          onRemove={(key) => handleRemove("long", key)}
          onRenameLabel={(key, label) =>
            handleRenameLabel("long", key, label)
          }
          onAddSlot={() => handleAddSlot("long")}
        />
      )}

      {activeTab === "video" && (
        <SlotGrid
          slots={config.video}
          aspectRatio="9/16"
          gridCols="grid-cols-3"
          onUpload={(key, file) => handleUpload("video", key, file)}
          onRemove={(key) => handleRemove("video", key)}
          onRenameLabel={(key, label) =>
            handleRenameLabel("video", key, label)
          }
          onAddSlot={() => handleAddSlot("video")}
        />
      )}

      {activeTab === "guide" && (
        <div className="space-y-4 text-sm">
          <div className="bg-bg border border-border rounded-lg p-4">
            <h3 className="font-medium text-text mb-2">Slot types</h3>
            <div className="space-y-2 text-muted text-xs">
              <div className="flex items-start gap-2">
                <span className="text-red font-bold">!</span>
                <span>
                  <strong>Required</strong> — Must be filled before publishing
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-amber font-bold">★</span>
                <span>
                  <strong>Recommended</strong> — Strongly encouraged for better
                  listings
                </span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-hint font-bold">○</span>
                <span>
                  <strong>Optional</strong> — Nice to have, can be added later
                </span>
              </div>
            </div>
          </div>

          <div className="bg-bg border border-border rounded-lg p-4">
            <h3 className="font-medium text-text mb-2">
              1×1 Square photos (7 slots)
            </h3>
            <p className="text-xs text-muted mb-2">
              Primary product images at 1000×1000px. Used as main thumbnails
              across all platforms.
            </p>
            <ul className="text-xs text-muted space-y-1 list-disc ml-4">
              <li>
                <strong>Main photo</strong> — Hero image, shown everywhere
              </li>
              <li>
                <strong>Sub photos 2-5</strong> — Additional angles and details
              </li>
              <li>
                <strong>SKU / Variant</strong> — Color or size variant shot
              </li>
              <li>
                <strong>Lifestyle</strong> — Product in context / in-use shot
              </li>
            </ul>
          </div>

          <div className="bg-bg border border-border rounded-lg p-4">
            <h3 className="font-medium text-text mb-2">
              Long / Banner photos (7 slots)
            </h3>
            <p className="text-xs text-muted mb-2">
              Wide-format images at 3:1 aspect ratio. Used for description
              sections on Shopee/Lazada.
            </p>
          </div>

          <div className="bg-bg border border-border rounded-lg p-4">
            <h3 className="font-medium text-text mb-2">Video (3 slots)</h3>
            <p className="text-xs text-muted mb-2">
              9:16 vertical videos in MP4 format. Used for TikTok, Reels, and
              Shorts.
            </p>
          </div>

          <div className="bg-amber-light border border-amber/20 rounded-lg p-4">
            <h3 className="font-medium text-amber mb-1">
              Drive naming convention
            </h3>
            <p className="text-xs text-muted">
              Tip: name files as{" "}
              <code className="font-mono bg-bg px-1 py-0.5 rounded">
                {product.sku}_main.jpg
              </code>{" "}
              for easy identification in Drive.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
