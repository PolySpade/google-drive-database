"use client";

import { useState, useMemo } from "react";
import { useTable } from "@/hooks/useTable";
import { useBrands } from "@/hooks/useBrands";
import { useFilters, type FilterGroup } from "@/hooks/useFilters";
import { useToast } from "@/components/ui/Toast";
import Topbar, { type ViewMode } from "@/components/layout/Topbar";
import FilterBar from "@/components/layout/FilterBar";
import StatsRow from "@/components/records/StatsRow";
import RecordTable, { type Column } from "@/components/records/RecordTable";
import RecordGrid from "@/components/records/RecordGrid";
import RecordModal, { type FieldDef } from "@/components/records/RecordModal";
import Badge from "@/components/ui/Badge";
import PostMediaModal from "@/components/media/PostMediaModal";
import PostCalendar from "@/components/posts/PostCalendar";
import type { Post, PostMedia } from "@/types";
import { truncate } from "@/lib/utils";

const POST_VIEW_OPTIONS: { mode: "table" | "grid" | "calendar"; icon: string; label: string }[] = [
  { mode: "table", icon: "☰", label: "Table" },
  { mode: "grid", icon: "▦", label: "Grid" },
  { mode: "calendar", icon: "📅", label: "Calendar" },
];

const POST_FIELDS: FieldDef[] = [
  { key: "brand_id", label: "Brand", type: "select", required: true },
  {
    key: "platforms",
    label: "Platforms",
    type: "multi-select",
    required: true,
    options: ["TikTok", "Instagram", "Facebook", "Shopee Feed", "YouTube Shorts"],
  },
  { key: "caption", label: "Caption", type: "textarea" },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: ["Draft", "Scheduled", "Published"],
  },
  { key: "scheduled_at", label: "Scheduled date & time", type: "datetime" },
  { key: "reach", label: "Reach", type: "text", placeholder: "e.g. 12.5K" },
];

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "brand",
    label: "Brand",
    accessor: (r) => r._brandName as string | undefined,
  },
  {
    key: "platform",
    label: "Platform",
    accessor: (r) => r.platforms as string[] | undefined,
  },
  {
    key: "status",
    label: "Status",
    accessor: (r) => r.status as string | undefined,
  },
];

function formatSchedule(dt: string | null): string | null {
  if (!dt) return null;
  const [date, time] = dt.split("T");
  if (!date) return null;
  const d = new Date(date + "T00:00:00");
  const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (!time) return dateStr;
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${dateStr}, ${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

const PLATFORM_COLORS: Record<string, { color: string; colorLight: string }> = {
  TikTok: { color: "#1A1916", colorLight: "#F0F0EE" },
  Instagram: { color: "#8B2020", colorLight: "#FAEBEB" },
  Facebook: { color: "#1A4A7A", colorLight: "#EAF0F8" },
  "Shopee Feed": { color: "#A0622A", colorLight: "#FBF0E6" },
  "YouTube Shorts": { color: "#8B2020", colorLight: "#FAEBEB" },
};

export default function PostsPage() {
  const { data: posts, addRecord, updateRecord, deleteRecord } =
    useTable<Post>("posts");
  const { brands, getBrandById, getBrandColor } = useBrands();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [mediaPost, setMediaPost] = useState<Post | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Migrate old data for backward compat
  const migrated = useMemo(
    () =>
      posts.map((p) => {
        let post = p;
        // platform (string) → platforms (array)
        const raw = post as Post & { platform?: string };
        if (!post.platforms && raw.platform) {
          post = { ...post, platforms: [raw.platform] } as Post;
        } else if (!post.platforms) {
          post = { ...post, platforms: [] as string[] } as Post;
        }
        // date-only scheduled_at → datetime (default 12:00 PM)
        if (post.scheduled_at && !post.scheduled_at.includes("T")) {
          post = { ...post, scheduled_at: `${post.scheduled_at}T12:00` };
        }
        return post;
      }),
    [posts]
  );

  const enriched = useMemo(
    () =>
      migrated.map((p) => ({
        ...p,
        _brandName: getBrandById(p.brand_id)?.name || "",
      })),
    [migrated, getBrandById]
  );

  const searched = useMemo(() => {
    if (!searchQuery) return enriched;
    const q = searchQuery.toLowerCase();
    return enriched.filter(
      (p) =>
        p.caption?.toLowerCase().includes(q) ||
        p.platforms.some((pl) => pl.toLowerCase().includes(q)) ||
        p._brandName.toLowerCase().includes(q)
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

  const displayData = filteredData as unknown as (Post & { _brandName: string })[];

  const stats = [
    { label: "Total posts", value: posts.length, icon: "📱" },
    { label: "Published", value: posts.filter((p) => p.status === "Published").length },
    { label: "Scheduled", value: posts.filter((p) => p.status === "Scheduled").length },
    { label: "Draft", value: posts.filter((p) => p.status === "Draft").length },
  ];

  const columns: Column<Post & { _brandName: string }>[] = [
    {
      key: "thumb",
      label: "",
      width: "48px",
      render: (p) => {
        const firstImage = p.media.find((m) => m.type === "image");
        return firstImage?.drive_file_id ? (
          <img
            src={`/api/drive/thumb/${firstImage.drive_file_id}`}
            alt=""
            className="w-10 h-10 rounded-md object-cover"
          />
        ) : (
          <div className="w-10 h-10 rounded-md bg-bg border border-border flex items-center justify-center text-hint text-xs">
            📱
          </div>
        );
      },
    },
    {
      key: "platforms",
      label: "Platforms",
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.platforms.map((pl) => {
            const colors = PLATFORM_COLORS[pl] || { color: "#888", colorLight: "#f5f5f5" };
            return <Badge key={pl} label={pl} variant="brand" color={colors.color} colorLight={colors.colorLight} />;
          })}
        </div>
      ),
    },
    {
      key: "caption",
      label: "Caption",
      render: (p) => (
        <span className="text-text text-sm">
          {p.caption ? truncate(p.caption, 60) : <span className="text-hint">No caption</span>}
        </span>
      ),
    },
    {
      key: "brand",
      label: "Brand",
      render: (p) => {
        const brand = getBrandById(p.brand_id);
        if (!brand) return <span className="text-hint text-xs">—</span>;
        const { color, colorLight } = getBrandColor(p.brand_id);
        return <Badge label={brand.name} variant="brand" color={color} colorLight={colorLight} />;
      },
    },
    {
      key: "status",
      label: "Status",
      render: (p) => <Badge label={p.status} />,
    },
    {
      key: "scheduled_at",
      label: "Scheduled",
      render: (p) => {
        const formatted = formatSchedule(p.scheduled_at);
        return formatted ? (
          <span className="font-mono text-xs text-muted">{formatted}</span>
        ) : (
          <span className="text-hint text-xs">—</span>
        );
      },
    },
    {
      key: "reach",
      label: "Reach",
      render: (p) =>
        p.reach ? (
          <span className="font-mono text-sm">{p.reach}</span>
        ) : (
          <span className="text-hint text-xs">—</span>
        ),
    },
  ];

  const handleSave = async (data: Record<string, unknown>) => {
    try {
      if (editingPost) {
        await updateRecord(editingPost.id, data as Partial<Post>);
        toast("Post updated");
      } else {
        await addRecord({
          ...data,
          media: [],
        } as unknown as Omit<Post, "id" | "created_at" | "updated_at">);
        toast("Post created");
      }
    } catch {
      toast("Failed to save post", "error");
    }
  };

  const handleDelete = async (post: Post) => {
    try {
      await deleteRecord(post.id);
      toast("Post deleted");
    } catch {
      toast("Failed to delete post", "error");
    }
  };

  const handleMediaSave = async (postId: string, media: PostMedia[]) => {
    try {
      await updateRecord(postId, { media } as Partial<Post>);
      toast("Media updated");
    } catch {
      toast("Failed to update media", "error");
    }
  };

  return (
    <>
      <Topbar
        title="Social Posts"
        showViewToggle
        viewMode={viewMode}
        viewOptions={POST_VIEW_OPTIONS}
        onViewModeChange={setViewMode}
        onSearch={setSearchQuery}
        onAdd={() => {
          setEditingPost(null);
          setModalOpen(true);
        }}
        addLabel="Add post"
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

      {viewMode === "calendar" ? (
        <PostCalendar
          data={displayData}
          onEdit={(p) => {
            setEditingPost(p);
            setModalOpen(true);
          }}
          onMediaOpen={(p) => setMediaPost(p)}
          getBrandColor={getBrandColor}
        />
      ) : viewMode === "table" ? (
        <div className="px-6">
          <RecordTable
            data={displayData}
            columns={columns}
            actions={(p) => (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMediaPost(p)}
                  className="text-hint hover:text-accent text-sm p-1"
                  title="Manage media"
                >
                  🖼
                </button>
                <button
                  onClick={() => {
                    setEditingPost(p);
                    setModalOpen(true);
                  }}
                  className="text-hint hover:text-text text-sm p-1"
                  title="Edit"
                >
                  ✎
                </button>
                <button
                  onClick={() => handleDelete(p)}
                  className="text-hint hover:text-red text-sm p-1"
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            )}
          />
        </div>
      ) : (
        <RecordGrid
          data={displayData}
          renderCard={(p) => {
            const firstImage = p.media.find((m) => m.type === "image");
            return (
              <div className="bg-surface border border-border rounded-xl overflow-hidden group">
                <div className="aspect-video bg-bg flex items-center justify-center relative">
                  {firstImage?.drive_file_id ? (
                    <img
                      src={`/api/drive/thumb/${firstImage.drive_file_id}`}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl text-hint">📱</span>
                  )}
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    {p.platforms.map((pl) => {
                      const colors = PLATFORM_COLORS[pl] || { color: "#888", colorLight: "#f5f5f5" };
                      return <Badge key={pl} label={pl} variant="brand" color={colors.color} colorLight={colors.colorLight} />;
                    })}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-sm text-text line-clamp-2 min-h-[2.5rem]">
                    {p.caption || <span className="text-hint">No caption</span>}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <Badge label={p.status} />
                    {p.reach && (
                      <span className="font-mono text-xs text-muted">{p.reach}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          }}
        />
      )}

      <RecordModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPost(null);
        }}
        onSave={handleSave}
        title={editingPost ? "Edit Post" : "New Post"}
        fields={POST_FIELDS}
        brands={brands}
        initialData={editingPost as unknown as Record<string, unknown>}
      />

      {mediaPost && (
        <PostMediaModal
          open={!!mediaPost}
          onClose={() => setMediaPost(null)}
          media={mediaPost.media}
          brandDriveFolderId={getBrandById(mediaPost.brand_id)?.drive_folder_id || null}
          postId={mediaPost.id}
          onSave={(media) => handleMediaSave(mediaPost.id, media)}
        />
      )}
    </>
  );
}
