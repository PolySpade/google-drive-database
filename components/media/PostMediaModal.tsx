"use client";

import { useState, useRef } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { useDrive } from "@/hooks/useDrive";
import type { PostMedia } from "@/types";

interface PostMediaModalProps {
  open: boolean;
  onClose: () => void;
  media: PostMedia[];
  brandDriveFolderId: string | null;
  postId: string;
  onSave: (media: PostMedia[]) => void;
}

export default function PostMediaModal({
  open,
  onClose,
  media: initialMedia,
  brandDriveFolderId,
  postId,
  onSave,
}: PostMediaModalProps) {
  const [images, setImages] = useState<PostMedia[]>(
    initialMedia.filter((m) => m.type === "image")
  );
  const [video, setVideo] = useState<PostMedia | null>(
    initialMedia.find((m) => m.type === "video") || null
  );
  const { uploadFile, deleteFile, uploading, error: driveError } = useDrive();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setUploadError(null);

    for (const file of Array.from(files)) {
      try {
        const result = await uploadFile(brandDriveFolderId, file, `Posts/${postId}`);
        const newMedia: PostMedia = {
          id: crypto.randomUUID(),
          type: "image",
          drive_file_id: result.fileId,
          drive_file_name: file.name,
          drive_thumb_url: result.thumbnailUrl,
          sort_order: images.length,
        };
        setImages((prev) => [...prev, newMedia]);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Upload failed");
      }
    }
    // Reset input so same file can be re-selected
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    try {
      const result = await uploadFile(brandDriveFolderId, file, `Posts/${postId}`);
      setVideo({
        id: crypto.randomUUID(),
        type: "video",
        drive_file_id: result.fileId,
        drive_file_name: file.name,
        drive_thumb_url: result.thumbnailUrl,
        sort_order: 0,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    }
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const removeImage = async (id: string) => {
    const img = images.find((m) => m.id === id);
    setImages((prev) => prev.filter((m) => m.id !== id));
    if (img?.drive_file_id) {
      try { await deleteFile(img.drive_file_id); } catch { /* non-blocking */ }
    }
  };

  const removeVideo = async () => {
    const fileId = video?.drive_file_id;
    setVideo(null);
    if (fileId) {
      try { await deleteFile(fileId); } catch { /* non-blocking */ }
    }
  };

  const handleSave = () => {
    const allMedia = [...images, ...(video ? [video] : [])];
    onSave(allMedia);
    onClose();
  };

  const displayError = uploadError || driveError;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Post Media"
      width="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save</Button>
        </>
      }
    >
      <div className="space-y-6">
        {displayError && (
          <div className="p-3 bg-red-light border border-red/20 rounded-lg text-xs text-red">
            {displayError}
          </div>
        )}

        {/* Images section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-text">Images</h3>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => imageInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "+ Add images"}
            </Button>
          </div>

          {images.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {images.map((img) => (
                <div key={img.id} className="relative group aspect-square">
                  {img.drive_file_id ? (
                    <img
                      src={`/api/drive/thumb/${img.drive_file_id}`}
                      alt={img.drive_file_name || ""}
                      className="w-full h-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="w-full h-full rounded-lg bg-bg border border-border flex items-center justify-center text-hint text-xs">
                      🖼
                    </div>
                  )}
                  <button
                    onClick={() => removeImage(img.id)}
                    className="absolute top-1 right-1 w-5 h-5 bg-red text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ✕
                  </button>
                  <div className="absolute bottom-1 left-1 right-1">
                    <span className="text-[9px] bg-surface/80 rounded px-1 py-0.5 text-muted truncate block">
                      {img.drive_file_name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center text-sm text-hint cursor-pointer hover:border-accent/40 transition-colors"
              onClick={() => imageInputRef.current?.click()}
            >
              Click to add images
            </div>
          )}
        </div>

        {/* Video section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-text">Video</h3>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />
            {!video && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => videoInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? "Uploading..." : "+ Add video"}
              </Button>
            )}
          </div>

          {video ? (
            <div className="flex items-center gap-3 p-3 bg-bg rounded-lg border border-border">
              <span className="text-2xl">🎬</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-text truncate">
                  {video.drive_file_name || "Video"}
                </div>
              </div>
              <button
                onClick={removeVideo}
                className="text-hint hover:text-red transition-colors"
              >
                ✕
              </button>
            </div>
          ) : (
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center text-sm text-hint cursor-pointer hover:border-accent/40 transition-colors"
              onClick={() => videoInputRef.current?.click()}
            >
              Click to add a video
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
