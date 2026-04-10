"use client";

import { useState } from "react";
import { useBrands } from "@/hooks/useBrands";
import { useTable } from "@/hooks/useTable";
import { useToast } from "@/components/ui/Toast";
import Topbar from "@/components/layout/Topbar";
import StatsRow from "@/components/records/StatsRow";
import BrandCard from "@/components/brands/BrandCard";
import BrandModal from "@/components/brands/BrandModal";
import type { Brand, Product, Post, Task } from "@/types";

const DEFAULT_BRAND_SLUGS = ["gamecove", "ogkils", "c-rup", "luxium"];

export default function BrandsPage() {
  const { brands, addRecord, updateRecord, deleteRecord } = useBrands();
  const { data: products } = useTable<Product>("products");
  const { data: posts } = useTable<Post>("posts");
  const { data: tasks } = useTable<Task>("tasks");
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);

  const stats = [
    { label: "Total brands", value: brands.length, icon: "◈" },
    {
      label: "Drive folders",
      value: brands.filter((b) => b.drive_created).length,
      icon: "📁",
    },
    { label: "Products", value: products.length, icon: "📦" },
    {
      label: "Active posts",
      value: posts.filter((p) => p.status === "Published").length,
      icon: "📱",
    },
  ];

  const handleSave = async (data: Partial<Brand>) => {
    try {
      if (editingBrand) {
        await updateRecord(editingBrand.id, data);
        toast("Brand updated");
      } else {
        const brand = await addRecord({
          ...data,
          drive_folder_id: null,
          drive_created: false,
        } as Omit<Brand, "id" | "created_at" | "updated_at">);

        // Create Drive folders
        try {
          const res = await fetch("/api/drive/folders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              brandName: data.name,
              brandId: brand.id,
            }),
          });

          if (res.ok) {
            const { folderId } = await res.json();
            await updateRecord(brand.id, {
              drive_folder_id: folderId,
              drive_created: true,
            } as Partial<Brand>);
          }
        } catch {
          // Drive folder creation failed silently — can retry later
        }

        toast("Brand created");
      }
    } catch {
      toast("Failed to save brand", "error");
    }
  };

  const handleCreateDriveFolder = async (brand: Brand) => {
    try {
      const res = await fetch("/api/drive/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandName: brand.name,
          brandId: brand.id,
        }),
      });

      if (res.ok) {
        const { folderId } = await res.json();
        await updateRecord(brand.id, {
          drive_folder_id: folderId,
          drive_created: true,
        } as Partial<Brand>);
        toast("Drive folder created");
      }
    } catch {
      toast("Failed to create Drive folder", "error");
    }
  };

  const handleDelete = async (brand: Brand) => {
    if (DEFAULT_BRAND_SLUGS.includes(brand.slug)) return;
    try {
      await deleteRecord(brand.id);
      toast("Brand deleted");
    } catch {
      toast("Failed to delete brand", "error");
    }
  };

  return (
    <>
      <Topbar
        title="Brands"
        onAdd={() => {
          setEditingBrand(null);
          setModalOpen(true);
        }}
        addLabel="New brand"
      />
      <StatsRow stats={stats} />

      <div className="px-6 py-2 space-y-2">
        {brands.map((brand) => (
          <BrandCard
            key={brand.id}
            brand={brand}
            productCount={
              products.filter((p) => p.brand_id === brand.id).length
            }
            postCount={posts.filter((p) => p.brand_id === brand.id).length}
            taskCount={tasks.filter((t) => t.brand_id === brand.id).length}
            isDefault={DEFAULT_BRAND_SLUGS.includes(brand.slug)}
            onEdit={() => {
              setEditingBrand(brand);
              setModalOpen(true);
            }}
            onDelete={() => handleDelete(brand)}
            onCreateDriveFolder={() => handleCreateDriveFolder(brand)}
          />
        ))}
        {brands.length === 0 && (
          <div className="text-center text-muted text-sm py-12">
            No brands yet. Create your first brand to get started.
          </div>
        )}
      </div>

      <BrandModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBrand(null);
        }}
        onSave={handleSave}
        brand={editingBrand}
      />
    </>
  );
}
