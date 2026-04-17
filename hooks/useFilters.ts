"use client";

import { useState, useMemo, useCallback } from "react";

export interface FilterGroup {
  key: string;
  label: string;
  accessor: (record: Record<string, unknown>) => string | string[] | null | undefined;
}

interface UseFiltersReturn {
  activeFilters: Record<string, Set<string>>;
  filterOptions: Record<string, string[]>;
  filteredData: Record<string, unknown>[];
  totalCount: number;
  filteredCount: number;
  toggleFilter: (groupKey: string, value: string) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
}

export function useFilters(
  data: Record<string, unknown>[],
  filterGroups: FilterGroup[]
): UseFiltersReturn {
  const [activeFilters, setActiveFilters] = useState<
    Record<string, Set<string>>
  >({});

  // Extract distinct values per filter group
  const filterOptions = useMemo(() => {
    const options: Record<string, string[]> = {};
    for (const group of filterGroups) {
      const values = new Set<string>();
      for (const record of data) {
        const val = group.accessor(record);
        if (Array.isArray(val)) {
          for (const v of val) if (v) values.add(v);
        } else if (val) {
          values.add(val);
        }
      }
      options[group.key] = Array.from(values).sort();
    }
    return options;
  }, [data, filterGroups]);

  // Apply filters: OR within group, AND across groups
  const filteredData = useMemo(() => {
    return data.filter((record) => {
      for (const group of filterGroups) {
        const active = activeFilters[group.key];
        if (!active || active.size === 0) continue;

        const val = group.accessor(record);
        if (Array.isArray(val)) {
          if (!val.some((v) => active.has(v))) return false;
        } else {
          if (!val || !active.has(val)) return false;
        }
      }
      return true;
    });
  }, [data, filterGroups, activeFilters]);

  const toggleFilter = useCallback((groupKey: string, value: string) => {
    setActiveFilters((prev) => {
      const next = { ...prev };
      const current = new Set(next[groupKey] || []);
      if (current.has(value)) {
        current.delete(value);
      } else {
        current.add(value);
      }
      if (current.size === 0) {
        delete next[groupKey];
      } else {
        next[groupKey] = current;
      }
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setActiveFilters({});
  }, []);

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  return {
    activeFilters,
    filterOptions,
    filteredData,
    totalCount: data.length,
    filteredCount: filteredData.length,
    toggleFilter,
    clearFilters,
    hasActiveFilters,
  };
}
