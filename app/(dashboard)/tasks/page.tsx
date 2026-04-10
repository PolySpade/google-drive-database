"use client";

import { useState, useMemo } from "react";
import { useTable } from "@/hooks/useTable";
import { useBrands } from "@/hooks/useBrands";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { useToast } from "@/components/ui/Toast";
import Topbar from "@/components/layout/Topbar";
import FilterBar from "@/components/layout/FilterBar";
import StatsRow from "@/components/records/StatsRow";
import RecordTable, { type Column } from "@/components/records/RecordTable";
import RecordModal, { type FieldDef } from "@/components/records/RecordModal";
import Badge from "@/components/ui/Badge";
import type { Task } from "@/types";

const TASK_FIELDS: FieldDef[] = [
  { key: "title", label: "Task title", type: "text", required: true },
  { key: "brand_id", label: "Brand", type: "select" },
  {
    key: "priority",
    label: "Priority",
    type: "select",
    options: ["High", "Medium", "Low"],
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: ["To do", "In progress", "Done"],
  },
  { key: "due_date", label: "Due date", type: "date" },
];

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "brand",
    label: "Brand",
    accessor: (r) => r._brandName as string | undefined,
  },
  {
    key: "priority",
    label: "Priority",
    accessor: (r) => r.priority as string | undefined,
  },
  {
    key: "status",
    label: "Status",
    accessor: (r) => r.status as string | undefined,
  },
];

export default function TasksPage() {
  const { data: tasks, addRecord, updateRecord, deleteRecord } =
    useTable<Task>("tasks");
  const { brands, getBrandById, getBrandColor } = useBrands();
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const enriched = useMemo(
    () =>
      tasks.map((t) => ({
        ...t,
        _brandName: t.brand_id ? getBrandById(t.brand_id)?.name || "" : "",
      })),
    [tasks, getBrandById]
  );

  const searched = useMemo(() => {
    if (!searchQuery) return enriched;
    const q = searchQuery.toLowerCase();
    return enriched.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t._brandName.toLowerCase().includes(q)
    );
  }, [enriched, searchQuery]);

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

  const displayData = filteredData as unknown as (Task & { _brandName: string })[];

  const stats = [
    { label: "Total tasks", value: tasks.length, icon: "✓" },
    { label: "To do", value: tasks.filter((t) => t.status === "To do").length },
    { label: "In progress", value: tasks.filter((t) => t.status === "In progress").length },
    { label: "Done", value: tasks.filter((t) => t.status === "Done").length },
  ];

  const columns: Column<Task & { _brandName: string }>[] = [
    {
      key: "title",
      label: "Task",
      render: (t) => <span className="font-medium text-text">{t.title}</span>,
    },
    {
      key: "brand",
      label: "Brand",
      render: (t) => {
        if (!t.brand_id) return <span className="text-hint text-xs">—</span>;
        const brand = getBrandById(t.brand_id);
        if (!brand) return <span className="text-hint text-xs">—</span>;
        const { color, colorLight } = getBrandColor(t.brand_id);
        return <Badge label={brand.name} variant="brand" color={color} colorLight={colorLight} />;
      },
    },
    {
      key: "priority",
      label: "Priority",
      render: (t) => <Badge label={t.priority} />,
    },
    {
      key: "status",
      label: "Status",
      render: (t) => <Badge label={t.status} />,
    },
    {
      key: "due_date",
      label: "Due date",
      render: (t) =>
        t.due_date ? (
          <span className="font-mono text-xs text-muted">{t.due_date}</span>
        ) : (
          <span className="text-hint text-xs">—</span>
        ),
    },
  ];

  const handleSave = async (data: Record<string, unknown>) => {
    try {
      if (editingTask) {
        await updateRecord(editingTask.id, data as Partial<Task>);
        toast("Task updated");
      } else {
        await addRecord(data as Omit<Task, "id" | "created_at" | "updated_at">);
        toast("Task created");
      }
    } catch {
      toast("Failed to save task", "error");
    }
  };

  const handleDelete = async (task: Task) => {
    try {
      await deleteRecord(task.id);
      toast("Task deleted");
    } catch {
      toast("Failed to delete task", "error");
    }
  };

  return (
    <>
      <Topbar
        title="Tasks"
        onSearch={setSearchQuery}
        onAdd={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
        addLabel="Add task"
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
          actions={(t) => (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setEditingTask(t);
                  setModalOpen(true);
                }}
                className="text-hint hover:text-text text-sm p-1"
                title="Edit"
              >
                ✎
              </button>
              <button
                onClick={() => handleDelete(t)}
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
          setEditingTask(null);
        }}
        onSave={handleSave}
        title={editingTask ? "Edit Task" : "New Task"}
        fields={TASK_FIELDS}
        brands={brands}
        initialData={editingTask as unknown as Record<string, unknown>}
      />
    </>
  );
}
