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
import RecordGrid from "@/components/records/RecordGrid";
import RecordGallery from "@/components/records/RecordGallery";
import type { ViewMode } from "@/components/layout/Topbar";
import RecordModal, { type FieldDef } from "@/components/records/RecordModal";
import Badge from "@/components/ui/Badge";
import MediaModal from "@/components/media/MediaModal";
import type { Product } from "@/types";
import {
  DEFAULT_SQUARE_SLOTS,
  DEFAULT_LONG_SLOTS,
  DEFAULT_VIDEO_SLOTS,
} from "@/types";

const PRODUCT_FIELDS: FieldDef[] = [
  { key: "name", label: "Product name", type: "text", required: true },
  { key: "sku", label: "SKU", type: "text", required: true },
  { key: "brand_id", label: "Brand", type: "select", required: true },
  { key: "category", label: "Category", type: "text" },
  { key: "price", label: "Price", type: "number" },
  { key: "stock", label: "Stock", type: "number" },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: ["Active", "Out of stock", "Pre-order", "Discontinued"],
  },
  { key: "platform", label: "Platform", type: "text" },
];

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "brand",
    label: "Brand",
    accessor: (r) => r._brandName as string | undefined,
  },
  {
    key: "category",
    label: "Category",
    accessor: (r) => r.category as string | undefined,
  },
  {
    key: "status",
    label: "Status",
    accessor: (r) => r.status as string | undefined,
  },
  {
    key: "platform",
    label: "Platform",
    accessor: (r) => r.platform as string | undefined,
  },
];

export default function ProductsPage() {
  const { data: products, addRecord, updateRecord, deleteRecord } =
    useTable<Product>("products");
  const { brands, getBrandById, getBrandColor } = useBrands();
  const { toast } = useToast();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [mediaProduct, setMediaProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Enrich products with brand name for filtering
  const enriched = useMemo(
    () =>
      products.map((p) => ({
        ...p,
        _brandName: getBrandById(p.brand_id)?.name || "",
      })),
    [products, getBrandById]
  );

  // Search filter
  const searched = useMemo(() => {
    if (!searchQuery) return enriched;
    const q = searchQuery.toLowerCase();
    return enriched.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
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

  const displayData = filteredData as unknown as (Product & { _brandName: string })[];

  const stats = [
    { label: "Total products", value: products.length, icon: "📦" },
    {
      label: "Active",
      value: products.filter((p) => p.status === "Active").length,
    },
    {
      label: "Out of stock",
      value: products.filter((p) => p.status === "Out of stock").length,
    },
    {
      label: "Pre-order",
      value: products.filter((p) => p.status === "Pre-order").length,
    },
  ];

  const columns: Column<Product & { _brandName: string }>[] = [
    {
      key: "thumb",
      label: "",
      width: "48px",
      render: (p) => {
        const mainSlot = p.media_config?.square?.[0];
        return mainSlot?.drive_file_id ? (
          <img
            src={`/api/drive/thumb/${mainSlot.drive_file_id}`}
            alt=""
            className="w-10 h-10 rounded-md object-cover"
          />
        ) : (
          <div className="w-10 h-10 rounded-md bg-bg border border-border flex items-center justify-center text-hint text-xs">
            📦
          </div>
        );
      },
    },
    {
      key: "name",
      label: "Product",
      render: (p) => {
        const photoCount =
          (p.media_config?.square?.filter((s) => s.drive_file_id).length || 0) +
          (p.media_config?.long?.filter((s) => s.drive_file_id).length || 0);
        const videoCount =
          p.media_config?.video?.filter((s) => s.drive_file_id).length || 0;
        return (
          <div>
            <div className="font-medium text-text">{p.name}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono text-[10px] text-hint">{p.sku}</span>
              {photoCount > 0 ? (
                <span className="text-[10px] text-blue font-medium">
                  {photoCount} photos
                </span>
              ) : videoCount > 0 ? null : (
                <span className="text-[10px] text-hint">No media</span>
              )}
              {videoCount > 0 && (
                <span className="text-[10px] text-red font-medium">
                  {videoCount} videos
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "brand",
      label: "Brand",
      render: (p) => {
        const brand = getBrandById(p.brand_id);
        if (!brand) return <span className="text-hint text-xs">—</span>;
        const { color, colorLight } = getBrandColor(p.brand_id);
        return (
          <Badge label={brand.name} variant="brand" color={color} colorLight={colorLight} />
        );
      },
    },
    { key: "category", label: "Category" },
    {
      key: "price",
      label: "Price",
      render: (p) =>
        p.price !== null ? (
          <span className="font-mono text-sm">
            ₱{p.price.toLocaleString("en-PH", { minimumFractionDigits: 0 })}
          </span>
        ) : (
          <span className="text-hint">—</span>
        ),
    },
    {
      key: "stock",
      label: "Stock",
      render: (p) => <span className="font-mono text-sm">{p.stock}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (p) => <Badge label={p.status} />,
    },
    { key: "platform", label: "Platform" },
  ];

  const handleSave = async (data: Record<string, unknown>) => {
    try {
      if (editingProduct) {
        await updateRecord(editingProduct.id, data as Partial<Product>);
        toast("Product updated");
      } else {
        await addRecord({
          ...data,
          media_config: {
            square: [...DEFAULT_SQUARE_SLOTS],
            long: [...DEFAULT_LONG_SLOTS],
            video: [...DEFAULT_VIDEO_SLOTS],
          },
        } as Omit<Product, "id" | "created_at" | "updated_at">);
        toast("Product created");
      }
    } catch {
      toast("Failed to save product", "error");
    }
  };

  const handleDelete = async (product: Product) => {
    try {
      await deleteRecord(product.id);
      toast("Product deleted");
    } catch {
      toast("Failed to delete product", "error");
    }
  };

  return (
    <>
      <Topbar
        title="Products"
        showViewToggle
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSearch={setSearchQuery}
        onAdd={() => {
          setEditingProduct(null);
          setModalOpen(true);
        }}
        addLabel="Add product"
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

      {viewMode === "table" && (
        <div className="px-6">
          <RecordTable
            data={displayData}
            columns={columns}
            actions={(p) => (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMediaProduct(p)}
                  className="text-hint hover:text-accent text-sm p-1"
                  title="Manage media"
                >
                  🖼
                </button>
                <button
                  onClick={() => {
                    setEditingProduct(p);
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
      )}

      {viewMode === "grid" && (
        <RecordGrid
          data={displayData}
          renderCard={(p) => {
            const mainSlot = p.media_config?.square?.[0];
            return (
              <div className="bg-surface border border-border rounded-xl overflow-hidden group">
                <div className="aspect-square bg-bg flex items-center justify-center relative">
                  {mainSlot?.drive_file_id ? (
                    <img
                      src={`/api/drive/thumb/${mainSlot.drive_file_id}`}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl text-hint">📦</span>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => setMediaProduct(p)}
                      className="text-white text-xs font-medium bg-accent px-3 py-1.5 rounded-lg"
                    >
                      Manage media
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <div className="font-medium text-sm text-text truncate">
                    {p.name}
                  </div>
                  <div className="font-mono text-[10px] text-hint mt-0.5">
                    {p.sku}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <Badge label={p.status} />
                    {p.price !== null && (
                      <span className="font-mono text-sm text-text">
                        ₱{p.price.toLocaleString("en-PH")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          }}
        />
      )}

      {viewMode === "gallery" && (
        <RecordGallery
          data={displayData}
          renderCard={(p) => {
            const allMedia = [
              ...(p.media_config?.square?.filter((s) => s.drive_file_id) || []),
              ...(p.media_config?.long?.filter((s) => s.drive_file_id) || []),
            ];
            const mainSlot = p.media_config?.square?.[0];
            const brand = getBrandById(p.brand_id);
            const { color, colorLight } = getBrandColor(p.brand_id);

            return (
              <div className="bg-surface border border-border rounded-xl overflow-hidden group">
                {/* Hero image — large */}
                <div className="relative bg-bg">
                  {mainSlot?.drive_file_id ? (
                    <img
                      src={`/api/drive/thumb/${mainSlot.drive_file_id}`}
                      alt={p.name}
                      className="w-full aspect-[4/3] object-cover"
                    />
                  ) : (
                    <div className="w-full aspect-[4/3] flex items-center justify-center">
                      <span className="text-5xl text-hint/40">📦</span>
                    </div>
                  )}
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      onClick={() => setMediaProduct(p)}
                      className="text-white text-xs font-medium bg-accent px-3 py-1.5 rounded-lg"
                    >
                      Media
                    </button>
                    <button
                      onClick={() => {
                        setEditingProduct(p);
                        setModalOpen(true);
                      }}
                      className="text-white text-xs font-medium bg-surface/20 backdrop-blur px-3 py-1.5 rounded-lg"
                    >
                      Edit
                    </button>
                  </div>
                  {/* Status badge overlay */}
                  <div className="absolute top-2 right-2">
                    <Badge label={p.status} />
                  </div>
                </div>

                {/* Thumbnail strip — show all uploaded media */}
                {allMedia.length > 1 && (
                  <div className="flex gap-1 p-2 bg-bg/50 overflow-x-auto">
                    {allMedia.slice(0, 6).map((slot) => (
                      <div
                        key={slot.slot_key}
                        className="w-12 h-12 rounded-md overflow-hidden shrink-0 border border-border/50"
                      >
                        {slot.drive_file_id ? (
                          <img
                            src={`/api/drive/thumb/${slot.drive_file_id}`}
                            alt={slot.slot_label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-bg flex items-center justify-center text-[10px] text-hint">
                            📷
                          </div>
                        )}
                      </div>
                    ))}
                    {allMedia.length > 6 && (
                      <div className="w-12 h-12 rounded-md bg-bg border border-border/50 flex items-center justify-center text-[10px] text-muted shrink-0">
                        +{allMedia.length - 6}
                      </div>
                    )}
                  </div>
                )}

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-text">{p.name}</div>
                      <div className="font-mono text-[10px] text-hint mt-0.5">
                        {p.sku}
                      </div>
                    </div>
                    {p.price !== null && (
                      <span className="font-serif text-lg font-semibold text-text shrink-0">
                        ₱{p.price.toLocaleString("en-PH")}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    {brand && (
                      <Badge
                        label={brand.name}
                        variant="brand"
                        color={color}
                        colorLight={colorLight}
                      />
                    )}
                    {p.category && (
                      <span className="text-xs text-muted">{p.category}</span>
                    )}
                    <span className="text-xs text-hint ml-auto">
                      {allMedia.length} media
                    </span>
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
          setEditingProduct(null);
        }}
        onSave={handleSave}
        title={editingProduct ? "Edit Product" : "New Product"}
        fields={PRODUCT_FIELDS}
        brands={brands}
        initialData={editingProduct as unknown as Record<string, unknown>}
      />

      {mediaProduct && (
        <MediaModal
          open={!!mediaProduct}
          onClose={() => setMediaProduct(null)}
          product={mediaProduct}
          onUpdateProduct={(updated) => {
            updateRecord(mediaProduct.id, updated);
            setMediaProduct(null);
          }}
        />
      )}
    </>
  );
}
