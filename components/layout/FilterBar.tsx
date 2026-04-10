"use client";

import FilterPill from "@/components/ui/FilterPill";
import type { FilterGroup } from "@/hooks/useFilters";

interface FilterBarProps {
  filterGroups: FilterGroup[];
  filterOptions: Record<string, string[]>;
  activeFilters: Record<string, Set<string>>;
  filteredCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onToggleFilter: (groupKey: string, value: string) => void;
  onClearFilters: () => void;
}

export default function FilterBar({
  filterGroups,
  filterOptions,
  activeFilters,
  filteredCount,
  totalCount,
  hasActiveFilters,
  onToggleFilter,
  onClearFilters,
}: FilterBarProps) {
  return (
    <div className="px-6 py-3 border-b border-border bg-surface flex items-center gap-4 overflow-x-auto">
      <div className="flex items-center gap-4 flex-1 min-w-0">
        {filterGroups.map((group) => {
          const options = filterOptions[group.key] || [];
          if (options.length === 0) return null;

          return (
            <div key={group.key} className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-hint uppercase tracking-wider whitespace-nowrap mr-1">
                {group.label}
              </span>
              {options.map((value) => (
                <FilterPill
                  key={value}
                  label={value}
                  active={activeFilters[group.key]?.has(value) || false}
                  onClick={() => onToggleFilter(group.key, value)}
                />
              ))}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="text-xs text-muted whitespace-nowrap">
          {hasActiveFilters
            ? `${filteredCount} of ${totalCount}`
            : `${totalCount} records`}
        </span>
        {hasActiveFilters && (
          <button
            onClick={onClearFilters}
            className="text-xs text-red hover:text-red/80 font-medium whitespace-nowrap"
          >
            ✕ Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
