"use client";

import { useTable } from "./useTable";
import type { Brand } from "@/types";
import { useCallback } from "react";

export function useBrands() {
  const table = useTable<Brand>("brands");

  const getBrandById = useCallback(
    (id: string) => table.data.find((b) => b.id === id) || null,
    [table.data]
  );

  const getBrandColor = useCallback(
    (brandId: string) => {
      const brand = table.data.find((b) => b.id === brandId);
      return brand
        ? { color: brand.color, colorLight: brand.color_light }
        : { color: "#888888", colorLight: "#f5f5f5" };
    },
    [table.data]
  );

  const getBrandName = useCallback(
    (brandId: string) => {
      const brand = table.data.find((b) => b.id === brandId);
      return brand?.name || "Unknown";
    },
    [table.data]
  );

  return {
    ...table,
    brands: table.data,
    getBrandById,
    getBrandColor,
    getBrandName,
  };
}
