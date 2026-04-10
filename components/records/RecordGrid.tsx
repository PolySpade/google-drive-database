"use client";

import type { BaseRecord } from "@/types";
import { ReactNode } from "react";

interface RecordGridProps<T extends BaseRecord> {
  data: T[];
  renderCard: (record: T) => ReactNode;
}

export default function RecordGrid<T extends BaseRecord>({
  data,
  renderCard,
}: RecordGridProps<T>) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 px-6 py-4">
      {data.map((record) => (
        <div key={record.id}>{renderCard(record)}</div>
      ))}
      {data.length === 0 && (
        <div className="col-span-full text-center text-sm text-muted py-12">
          No records found
        </div>
      )}
    </div>
  );
}
