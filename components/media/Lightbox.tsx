"use client";

interface LightboxProps {
  open: boolean;
  onClose: () => void;
  src: string;
  alt?: string;
  isVideo?: boolean;
}

export default function Lightbox({
  open,
  onClose,
  src,
  alt = "",
  isVideo = false,
}: LightboxProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-white/80 hover:text-white text-xl z-10"
      >
        ✕
      </button>
      <div
        className="max-w-4xl max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {isVideo ? (
          <video
            src={src}
            controls
            autoPlay
            className="max-w-full max-h-[90vh] rounded-lg"
          />
        ) : (
          <img
            src={src}
            alt={alt}
            className="max-w-full max-h-[90vh] rounded-lg object-contain"
          />
        )}
      </div>
    </div>
  );
}
