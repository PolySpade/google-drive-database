"use client";

import { useState, useMemo } from "react";
import { useTable } from "@/hooks/useTable";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { useToast } from "@/components/ui/Toast";
import Topbar from "@/components/layout/Topbar";
import FilterBar from "@/components/layout/FilterBar";
import StatsRow from "@/components/records/StatsRow";
import RecordTable, { type Column } from "@/components/records/RecordTable";
import RecordModal, { type FieldDef } from "@/components/records/RecordModal";
import Badge from "@/components/ui/Badge";
import type { Supplier } from "@/types";

const SUPPLIER_FIELDS: FieldDef[] = [
  { key: "name", label: "Supplier name", type: "text", required: true },
  { key: "contact_email", label: "Contact email", type: "email" },
  { key: "category", label: "Category", type: "text" },
  { key: "country", label: "Country", type: "text" },
  { key: "lead_time", label: "Lead time", type: "text", placeholder: "e.g. 14-21 days" },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: ["Active", "Inactive", "Prospecting"],
  },
];

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "category",
    label: "Category",
    accessor: (r) => r.category as string | undefined,
  },
  {
    key: "country",
    label: "Country",
    accessor: (r) => r.country as string | undefined,
  },
  {
    key: "status",
    label: "Status",
    accessor: (r) => r.status as string | undefined,
  },
];

export default function SuppliersPage() {
  const { data: suppliers, addRecord, updateRecord, deleteRecord } =
    useTable<Supplier>("suppliers");
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const searched = useMemo(() => {
    if (!searchQuery) return suppliers;
    const q = searchQuery.toLowerCase();
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.contact_email?.toLowerCase().includes(q) ||
        s.category?.toLowerCase().includes(q) ||
        s.country?.toLowerCase().includes(q)
    );
  }, [suppliers, searchQuery]);

  const {
    activeFilters,
    filterOptions,
    filteredData,
    totalCount,
    filteredCount,
    toggleFilter,
    clearFilters,
    hasActiveFilters,
  } = useFilters(searched as unknown as Record<string, unknown>[], FILTER_GROUPS);

  const displayData = filteredData as unknown as Supplier[];

  const stats = [
    { label: "Total suppliers", value: suppliers.length, icon: "🏭" },
    { label: "Active", value: suppliers.filter((s) => s.status === "Active").length },
    { label: "Inactive", value: suppliers.filter((s) => s.status === "Inactive").length },
    { label: "Prospecting", value: suppliers.filter((s) => s.status === "Prospecting").length },
  ];

  const columns: Column<Supplier>[] = [
    {
      key: "name",
      label: "Supplier",
      render: (s) => <span className="font-medium text-text">{s.name}</span>,
    },
    {
      key: "contact_email",
      label: "Email",
      render: (s) =>
        s.contact_email ? (
          <a
            href={`mailto:${s.contact_email}`}
            className="text-accent hover:underline text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            {s.contact_email}
          </a>
        ) : (
          <span className="text-hint text-xs">—</span>
        ),
    },
    { key: "category", label: "Category" },
    { key: "country", label: "Country" },
    {
      key: "lead_time",
      label: "Lead time",
      render: (s) =>
        s.lead_time ? (
          <span className="font-mono text-xs text-muted">{s.lead_time}</span>
        ) : (
          <span className="text-hint text-xs">—</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (s) => <Badge label={s.status} />,
    },
  ];

  const handleSave = async (data: Record<string, unknown>) => {
    try {
      if (editingSupplier) {
        await updateRecord(editingSupplier.id, data as Partial<Supplier>);
        toast("Supplier updated");
      } else {
        await addRecord(data as Omit<Supplier, "id" | "created_at" | "updated_at">);
        toast("Supplier created");
      }
    } catch {
      toast("Failed to save supplier", "error");
    }
  };

  const handleDelete = async (supplier: Supplier) => {
    try {
      await deleteRecord(supplier.id);
      toast("Supplier deleted");
    } catch {
      toast("Failed to delete supplier", "error");
    }
  };

  return (
    <>
      <Topbar
        title="Suppliers"
        onSearch={setSearchQuery}
        onAdd={() => {
          setEditingSupplier(null);
          setModalOpen(true);
        }}
        addLabel="Add supplier"
      />
      <FilterBar
        filterGroups={FILTER_GROUPS}
        filterOptions={filterOptions}
        activeFilters={activeFilters}
        filteredCount={filteredCount}
        totalCount={totalCount}
        hasActiveFilters={hasActiveFilters}
        onToggleFilter={toggleFilter}
        onClearFilters={clearFilters}
      />
      <StatsRow stats={stats} />

      <div className="px-6">
        <RecordTable
          data={displayData}
          columns={columns}
          actions={(s) => (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setEditingSupplier(s);
                  setModalOpen(true);
                }}
                className="text-hint hover:text-text text-sm p-1"
                title="Edit"
              >
                ✎
              </button>
              <button
                onClick={() => handleDelete(s)}
                className="text-hint hover:text-red text-sm p-1"
                title="Delete"
              >
                ✕
              </button>
            </div>
          )}
        />
      </div>

      <RecordModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingSupplier(null);
        }}
        onSave={handleSave}
        title={editingSupplier ? "Edit Supplier" : "New Supplier"}
        fields={SUPPLIER_FIELDS}
        initialData={editingSupplier as unknown as Record<string, unknown>}
      />
    </>
  );
}
