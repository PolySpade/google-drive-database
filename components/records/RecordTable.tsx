"use client";

import type { BaseRecord } from "@/types";
import { ReactNode } from "react";

export interface Column<T> {
  key: string;
  label: string;
  width?: string;
  render?: (record: T) => ReactNode;
}

interface RecordTableProps<T extends BaseRecord> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (record: T) => void;
  actions?: (record: T) => ReactNode;
}

export default function RecordTable<T extends BaseRecord>({
  data,
  columns,
  onRowClick,
  actions,
}: RecordTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                className="text-left text-[10px] font-semibold uppercase tracking-wider text-hint px-4 py-3"
                style={{ width: col.width }}
              >
                {col.label}
              </th>
            ))}
            {actions && (
              <th className="text-right text-[10px] font-semibold uppercase tracking-wider text-hint px-4 py-3 w-24">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((record, i) => (
            <tr
              key={record.id}
              onClick={() => onRowClick?.(record)}
              className={`border-b border-border/50 transition-colors hover:bg-bg/50 ${
                onRowClick ? "cursor-pointer" : ""
              } ${i % 2 === 0 ? "" : "bg-bg/30"}`}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-sm">
                  {col.render
                    ? col.render(record)
                    : String(
                        (record as Record<string, unknown>)[col.key] ?? ""
                      )}
                </td>
              ))}
              {actions && (
                <td className="px-4 py-3 text-right">{actions(record)}</td>
              )}
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td
                colSpan={columns.length + (actions ? 1 : 0)}
                className="px-4 py-12 text-center text-sm text-muted"
              >
                No records found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
