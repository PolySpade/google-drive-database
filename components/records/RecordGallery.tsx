"use client";

import type { BaseRecord } from "@/types";
import { ReactNode } from "react";

interface RecordGalleryProps<T extends BaseRecord> {
  data: T[];
  renderCard: (record: T) => ReactNode;
}

export default function RecordGallery<T extends BaseRecord>({
  data,
  renderCard,
}: RecordGalleryProps<T>) {
  return (
    <div className="px-6 py-4">
      {data.length === 0 ? (
        <div className="text-center text-sm text-muted py-12">
          No records found
        </div>
      ) : (
        <div className="columns-1 md:columns-2 lg:columns-3 gap-4 space-y-4">
          {data.map((record) => (
            <div key={record.id} className="break-inside-avoid">
              {renderCard(record)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
