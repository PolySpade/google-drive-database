"use client";

import { useMemo, useState } from "react";
import { useTable } from "@/hooks/useTable";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { useToast } from "@/components/ui/Toast";
import Topbar from "@/components/layout/Topbar";
import FilterBar from "@/components/layout/FilterBar";
import RecordTable, { type Column } from "@/components/records/RecordTable";
import RecordModal, { type FieldDef } from "@/components/records/RecordModal";
import Badge from "@/components/ui/Badge";
import type { CustomCategory, CustomRecord } from "@/types";

export default function CustomCategoryPage({
  params,
}: {
  params: { catId: string };
}) {
  const { data: categories } = useTable<CustomCategory>("custom_categories");
  const {
    data: allRecords,
    addRecord,
    updateRecord,
    deleteRecord,
  } = useTable<CustomRecord>("custom_records");
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<CustomRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const category = categories.find((c) => c.slug === params.catId);

  const records = useMemo(
    () =>
      category
        ? allRecords.filter((r) => r.category_id === category.id)
        : [],
    [allRecords, category]
  );

  if (!category) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-muted">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-sm">Category not found</p>
        </div>
      </div>
    );
  }

  const schema = category.field_schema;
  const visibleFields = schema
    .filter((f) => f.type !== "textarea")
    .slice(0, 6);

  const columns: Column<CustomRecord>[] = visibleFields.map((field, i) => ({
    key: field.key,
    label: field.label,
    render: (record: CustomRecord) => {
      const value = record.data[field.key];
      const str = value != null ? String(value) : "";

      if (!str) return <span className="text-hint text-xs">&mdash;</span>;
      if (i === 0)
        return <span className="font-medium text-text">{str}</span>;
      if (field.type === "badge" || field.type === "select")
        return <Badge label={str} />;
      if (field.type === "date")
        return (
          <span className="font-mono text-xs text-muted">{str}</span>
        );
      if (field.type === "number")
        return <span className="font-mono text-sm">{str}</span>;
      return <span className="text-sm text-text">{str}</span>;
    },
  }));

  const filterGroups: FilterGroup[] = schema
    .filter((f) => f.type === "select" || f.type === "badge")
    .map((f) => ({
      key: f.key,
      label: f.label,
      accessor: (r: Record<string, unknown>) => {
        const data = r.data as Record<string, unknown> | undefined;
        return data?.[f.key] as string | undefined;
      },
    }));

  const searched = searchQuery
    ? records.filter((r) =>
        Object.values(r.data).some((v) =>
          String(v).toLowerCase().includes(searchQuery.toLowerCase())
        )
      )
    : records;

  const modalFields: FieldDef[] = schema.map((f) => ({
    key: f.key,
    label: f.label,
    type: f.type,
    required: f.required,
    options: f.options,
  }));

  const handleSave = async (formData: Record<string, unknown>) => {
    try {
      if (editingRecord) {
        await updateRecord(editingRecord.id, {
          data: formData,
        } as Partial<CustomRecord>);
        toast("Record updated");
      } else {
        await addRecord({
          category_id: category.id,
          data: formData,
        } as unknown as Omit<
          CustomRecord,
          "id" | "created_at" | "updated_at"
        >);
        toast("Record created");
      }
    } catch {
      toast("Failed to save record", "error");
    }
  };

  const handleDelete = async (record: CustomRecord) => {
    try {
      await deleteRecord(record.id);
      toast("Record deleted");
    } catch {
      toast("Failed to delete record", "error");
    }
  };

  return (
    <CategoryTableInner
      category={category}
      columns={columns}
      filterGroups={filterGroups}
      searched={searched}
      modalFields={modalFields}
      modalOpen={modalOpen}
      setModalOpen={setModalOpen}
      editingRecord={editingRecord}
      setEditingRecord={setEditingRecord}
      setSearchQuery={setSearchQuery}
      handleSave={handleSave}
      handleDelete={handleDelete}
    />
  );
}

function CategoryTableInner({
  category,
  columns,
  filterGroups,
  searched,
  modalFields,
  modalOpen,
  setModalOpen,
  editingRecord,
  setEditingRecord,
  setSearchQuery,
  handleSave,
  handleDelete,
}: {
  category: CustomCategory;
  columns: Column<CustomRecord>[];
  filterGroups: FilterGroup[];
  searched: CustomRecord[];
  modalFields: FieldDef[];
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
  editingRecord: CustomRecord | null;
  setEditingRecord: (v: CustomRecord | null) => void;
  setSearchQuery: (v: string) => void;
  handleSave: (data: Record<string, unknown>) => Promise<void>;
  handleDelete: (record: CustomRecord) => Promise<void>;
}) {
  const {
    activeFilters,
    filterOptions,
    filteredData,
    totalCount,
    filteredCount,
    toggleFilter,
    clearFilters,
    hasActiveFilters,
  } = useFilters(
    searched as unknown as Record<string, unknown>[],
    filterGroups
  );

  const displayData = filteredData as unknown as CustomRecord[];

  return (
    <>
      <Topbar
        title={`${category.icon} ${category.label}`}
        onSearch={setSearchQuery}
        onAdd={() => {
          setEditingRecord(null);
          setModalOpen(true);
        }}
        addLabel="Add record"
      />
      {filterGroups.length > 0 && (
        <FilterBar
          filterGroups={filterGroups}
          filterOptions={filterOptions}
          activeFilters={activeFilters}
          filteredCount={filteredCount}
          totalCount={totalCount}
          hasActiveFilters={hasActiveFilters}
          onToggleFilter={toggleFilter}
          onClearFilters={clearFilters}
        />
      )}

      <div className="px-6 pt-4">
        <RecordTable
          data={displayData}
          columns={columns}
          actions={(r) => (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setEditingRecord(r);
                  setModalOpen(true);
                }}
                className="text-hint hover:text-text text-sm p-1"
                title="Edit"
              >
                ✎
              </button>
              <button
                onClick={() => handleDelete(r)}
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
          setEditingRecord(null);
        }}
        onSave={handleSave}
        title={editingRecord ? "Edit Record" : "New Record"}
        fields={modalFields}
        initialData={
          editingRecord
            ? (editingRecord.data as Record<string, unknown>)
            : null
        }
      />
    </>
  );
}
