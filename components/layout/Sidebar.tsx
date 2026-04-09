"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBrands } from "@/hooks/useBrands";
import { useTable } from "@/hooks/useTable";
import SchemaBuilder from "@/components/schema/SchemaBuilder";
import type { Product, Post, Supplier, Task, CustomCategory, CustomRecord } from "@/types";

interface NavItem {
  label: string;
  href: string;
  icon: string;
  count?: number;
}

export default function Sidebar() {
  const pathname = usePathname();
  const { brands } = useBrands();
  const { data: products } = useTable<Product>("products");
  const { data: posts } = useTable<Post>("posts");
  const { data: suppliers } = useTable<Supplier>("suppliers");
  const { data: tasks } = useTable<Task>("tasks");
  const { data: categories, refresh: refreshCategories } = useTable<CustomCategory>("custom_categories");
  const { data: customRecords } = useTable<CustomRecord>("custom_records");

  const [schemaOpen, setSchemaOpen] = useState(false);

  const recordItems: NavItem[] = [
    { label: "Products", href: "/products", icon: "📦", count: products.length },
    { label: "Social Posts", href: "/posts", icon: "📱", count: posts.length },
    { label: "Suppliers", href: "/suppliers", icon: "🏭", count: suppliers.length },
    { label: "Tasks", href: "/tasks", icon: "✓", count: tasks.length },
    { label: "Brands", href: "/brands", icon: "◈", count: brands.length },
  ];

  const customItems: NavItem[] = categories.map((cat) => ({
    label: cat.label,
    href: `/${cat.slug}`,
    icon: cat.icon,
    count: customRecords.filter((r) => r.category_id === cat.id).length,
  }));

  const storageItems: NavItem[] = [
    { label: "Drive Browser", href: "/drive", icon: "📁" },
  ];

  const renderNavItem = (item: NavItem) => {
    const isActive = pathname === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors mb-0.5 ${
          isActive
            ? "bg-accent/5 text-accent border-l-2 border-accent font-medium"
            : "text-muted hover:text-text hover:bg-bg"
        }`}
      >
        <span className="text-sm w-5 text-center">{item.icon}</span>
        <span className="flex-1">{item.label}</span>
        {item.count !== undefined && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
              isActive ? "bg-accent/10 text-accent" : "bg-bg text-hint"
            }`}
          >
            {item.count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <aside className="w-60 h-screen bg-surface border-r border-border flex flex-col fixed left-0 top-0">
        <div className="px-5 py-5 border-b border-border">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-lg">✦</span>
            <span className="font-serif text-lg font-semibold text-text">Luxium DB</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <div className="mb-6">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-hint">
                Records
              </span>
              <button
                onClick={() => setSchemaOpen(true)}
                className="text-hint hover:text-accent text-sm leading-none transition-colors"
                title="Add custom category"
              >
                +
              </button>
            </div>
            {recordItems.map(renderNavItem)}
            {customItems.map(renderNavItem)}
          </div>

          <div>
            <div className="px-2 mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-hint">
                Storage
              </span>
            </div>
            {storageItems.map(renderNavItem)}
          </div>
        </nav>

        <div className="px-4 py-3 border-t border-border">
          <div className="text-xs text-hint">Luxium DB v1.0</div>
        </div>
      </aside>

      <SchemaBuilder
        open={schemaOpen}
        onClose={() => setSchemaOpen(false)}
        onSaved={() => refreshCategories()}
      />
    </>
  );
}
