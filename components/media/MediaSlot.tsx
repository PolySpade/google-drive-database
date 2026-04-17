"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import type { MediaSlot as MediaSlotType } from "@/types";

interface MediaSlotProps {
  slot: MediaSlotType;
  aspectRatio: string;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  onRenameLabel: (newLabel: string) => void;
}

export default function MediaSlot({
  slot,
  aspectRatio,
  onUpload,
  onRemove,
  onRenameLabel,
}: MediaSlotProps) {
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(slot.slot_label);
  const [uploading, setUploading] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [imgStatus, setImgStatus] = useState<"loading" | "loaded" | "error">(
    "loading"
  );
  const [retryCount, setRetryCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);

  const isFilled = !!slot.drive_file_id;
  const isVideo = aspectRatio === "9/16";
  const proxyUrl = slot.drive_file_id ? `/api/drive/thumb/${slot.drive_file_id}` : null;

  // Reset image status when file changes
  useEffect(() => {
    if (proxyUrl) {
      setImgStatus("loading");
      setRetryCount(0);
    }
  }, [proxyUrl]);

  // Auto-retry on error (up to 5 times, 2s apart)
  const retryLoad = useCallback(() => {
    if (retryCount < 5 && proxyUrl) {
      retryTimerRef.current = setTimeout(() => {
        setRetryCount((c) => c + 1);
        setImgStatus("loading");
      }, 2000);
    }
  }, [retryCount, proxyUrl]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleLabelBlur = () => {
    setEditingLabel(false);
    if (labelValue.trim() && labelValue !== slot.slot_label) {
      onRenameLabel(labelValue.trim());
    } else {
      setLabelValue(slot.slot_label);
    }
  };

  // Cache-bust URL for retries
  const imgSrc = proxyUrl
    ? retryCount > 0
      ? `${proxyUrl}?retry=${retryCount}`
      : proxyUrl
    : "";

  return (
    <div
      className="relative group"
      style={{ aspectRatio }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={isVideo ? "video/*" : "image/*"}
        onChange={handleFileChange}
        className="hidden"
      />

      {isFilled ? (
        <>
          {isVideo ? (
            <video
              src={imgSrc}
              className="w-full h-full rounded-lg object-cover bg-bg"
              muted
              onMouseEnter={(e) => (e.target as HTMLVideoElement).play()}
              onMouseLeave={(e) => (e.target as HTMLVideoElement).pause()}
            />
          ) : proxyUrl ? (
            <>
              {/* Loading spinner overlay */}
              {imgStatus === "loading" && (
                <div className="absolute inset-0 rounded-lg bg-bg border border-border flex flex-col items-center justify-center gap-2 z-10">
                  <div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                  <span className="text-[10px] text-hint">Loading...</span>
                </div>
              )}

              {/* Actual image */}
              <img
                key={retryCount}
                src={imgSrc}
                alt={slot.slot_label}
                className={`w-full h-full rounded-lg object-cover bg-bg transition-opacity ${
                  imgStatus === "loaded" ? "opacity-100" : "opacity-0"
                }`}
                onLoad={() => setImgStatus("loaded")}
                onError={() => {
                  setImgStatus("error");
                  retryLoad();
                }}
              />

              {/* Error fallback (after all retries exhausted) */}
              {imgStatus === "error" && retryCount >= 5 && (
                <div className="absolute inset-0 rounded-lg bg-bg border border-border flex flex-col items-center justify-center gap-1 z-10">
                  <span className="text-lg">📷</span>
                  <span className="text-[10px] text-hint px-2 text-center truncate w-full">
                    {slot.drive_file_name || "Image"}
                  </span>
                </div>
              )}

              {/* Retrying indicator */}
              {imgStatus === "error" && retryCount < 5 && (
                <div className="absolute inset-0 rounded-lg bg-bg border border-border flex flex-col items-center justify-center gap-2 z-10">
                  <div className="w-5 h-5 border-2 border-amber/30 border-t-amber rounded-full animate-spin" />
                  <span className="text-[10px] text-hint">
                    Retrying... ({retryCount}/5)
                  </span>
                </div>
              )}
            </>
          ) : (
            /* No thumbnail URL — show file icon with name */
            <div className="w-full h-full rounded-lg bg-bg border border-border flex flex-col items-center justify-center gap-1">
              <span className="text-2xl">📷</span>
              <span className="text-[10px] text-muted px-2 text-center truncate w-full">
                {slot.drive_file_name || "Uploaded"}
              </span>
            </div>
          )}

          {/* Remove button on hover */}
          {hovered && (
            <button
              onClick={onRemove}
              className="absolute top-1.5 right-1.5 w-6 h-6 bg-red text-white rounded-full flex items-center justify-center text-xs hover:bg-red/80 z-20"
            >
              ✕
            </button>
          )}
        </>
      ) : (
        <>
          {/* Empty state */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full h-full rounded-lg border-2 border-dashed border-border hover:border-accent/40 bg-bg/50 flex flex-col items-center justify-center gap-1.5 transition-colors"
          >
            {uploading ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-5 h-5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
                <span className="text-xs text-accent">Uploading...</span>
              </div>
            ) : (
              <>
                <span className="text-xl text-hint">+</span>
                {slot.slot_hint && (
                  <span className="text-[10px] text-hint px-2 text-center">
                    {slot.slot_hint}
                  </span>
                )}
              </>
            )}
          </button>
        </>
      )}

      {/* Label badge */}
      <div className="absolute bottom-1.5 left-1.5 right-1.5 z-20">
        <div className="flex items-center gap-1">
          {slot.is_required && (
            <span className="text-[10px] text-red font-bold">!</span>
          )}
          {editingLabel ? (
            <input
              type="text"
              value={labelValue}
              onChange={(e) => setLabelValue(e.target.value)}
              onBlur={handleLabelBlur}
              onKeyDown={(e) => e.key === "Enter" && handleLabelBlur()}
              autoFocus
              className="text-[10px] bg-surface/90 border border-border rounded px-1.5 py-0.5 w-full focus:outline-none focus:border-accent/40"
            />
          ) : (
            <button
              onClick={() => setEditingLabel(true)}
              className="text-[10px] bg-surface/90 border border-border/50 rounded-md px-1.5 py-0.5 text-muted truncate hover:bg-surface"
            >
              {slot.slot_label}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
