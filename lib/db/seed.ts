import type { Brand, Product, Post, Supplier, Task, TableFile, MediaSlotConfig } from "@/types";
import type { DriveClient } from "@/lib/drive/client";
import {
  DEFAULT_SQUARE_SLOTS,
  DEFAULT_LONG_SLOTS,
  DEFAULT_VIDEO_SLOTS,
} from "@/types";
import { loadManifest } from "@/lib/drive/manifest";
import { writeJsonFile } from "@/lib/drive/operations";

function makeMediaConfig(): MediaSlotConfig {
  return {
    square: DEFAULT_SQUARE_SLOTS.map((s) => ({ ...s })),
    long: DEFAULT_LONG_SLOTS.map((s) => ({ ...s })),
    video: DEFAULT_VIDEO_SLOTS.map((s) => ({ ...s })),
  };
}

const now = new Date().toISOString();

const SEED_BRANDS: Brand[] = [
  { id: "b1", name: "GameCove", slug: "gamecove", icon: "🎮", color: "#A0622A", color_light: "#FBF0E6", description: "Retro gaming handhelds and accessories", drive_folder_id: null, drive_created: false, created_at: now, updated_at: now },
  { id: "b2", name: "OGKILS", slug: "ogkils", icon: "🏸", color: "#2A5C45", color_light: "#EAF2EE", description: "Badminton equipment and gear", drive_folder_id: null, drive_created: false, created_at: now, updated_at: now },
  { id: "b3", name: "C-RUP", slug: "c-rup", icon: "☕", color: "#4A3080", color_light: "#EEEAF8", description: "Coffee syrups and beverages", drive_folder_id: null, drive_created: false, created_at: now, updated_at: now },
  { id: "b4", name: "Luxium", slug: "luxium", icon: "✦", color: "#1A4A7A", color_light: "#EAF0F8", description: "Parent brand", drive_folder_id: null, drive_created: false, created_at: now, updated_at: now },
];

const SEED_PRODUCTS: Product[] = [
  { id: "p1", name: "Anbernic RG35XX H", sku: "GC-RG35H", brand_id: "b1", category: "Handheld", price: 2199, stock: 45, status: "Active", platform: "Shopee", media_config: makeMediaConfig(), created_at: now, updated_at: now },
  { id: "p2", name: "Miyoo Mini Plus", sku: "GC-MMP01", brand_id: "b1", category: "Handheld", price: 2799, stock: 12, status: "Active", platform: "Shopee", media_config: makeMediaConfig(), created_at: now, updated_at: now },
  { id: "p3", name: "DS-BOOM-10", sku: "OGK-B10", brand_id: "b2", category: "Racket", price: 4500, stock: 30, status: "Active", platform: "Lazada", media_config: makeMediaConfig(), created_at: now, updated_at: now },
  { id: "p4", name: "O-DJ-33 Pro", sku: "OGK-DJ33", brand_id: "b2", category: "Shuttlecock", price: 890, stock: 0, status: "Out of stock", platform: "Shopee", media_config: makeMediaConfig(), created_at: now, updated_at: now },
  { id: "p5", name: "C-RUP Brown Sugar", sku: "CRP-BS01", brand_id: "b3", category: "Syrup", price: 299, stock: 100, status: "Pre-order", platform: "Facebook", media_config: makeMediaConfig(), created_at: now, updated_at: now },
];

const SEED_POSTS: Post[] = [
  { id: "po1", brand_id: "b1", platforms: ["TikTok", "Instagram"], caption: "RG35XX H unboxing — best budget handheld 2024!", status: "Published", scheduled_at: "2026-04-10T18:00", reach: "12.5K", media: [], created_at: now, updated_at: now },
  { id: "po2", brand_id: "b2", platforms: ["Instagram"], caption: "New racket drop: DS-BOOM-10 🏸", status: "Scheduled", scheduled_at: "2026-04-15T14:30", reach: null, media: [], created_at: now, updated_at: now },
  { id: "po3", brand_id: "b3", platforms: ["Facebook", "Instagram"], caption: "Brown sugar syrup now available for pre-order!", status: "Draft", scheduled_at: null, reach: null, media: [], created_at: now, updated_at: now },
  { id: "po4", brand_id: "b1", platforms: ["YouTube Shorts", "TikTok"], caption: "Miyoo Mini Plus vs RG35XX H comparison", status: "Published", scheduled_at: "2026-04-12T09:00", reach: "8.2K", media: [], created_at: now, updated_at: now },
];

const SEED_SUPPLIERS: Supplier[] = [
  { id: "s1", name: "Shenzhen Anbernic Tech", contact_email: "sales@anbernic.com", category: "Electronics", country: "China", lead_time: "14-21 days", status: "Active", created_at: now, updated_at: now },
  { id: "s2", name: "OGKILS HQ", contact_email: "supply@ogkils.kr", category: "Sports Equipment", country: "South Korea", lead_time: "7-10 days", status: "Active", created_at: now, updated_at: now },
  { id: "s3", name: "PH Syrup Co.", contact_email: "info@phsyrup.ph", category: "Food & Beverage", country: "Philippines", lead_time: "3-5 days", status: "Prospecting", created_at: now, updated_at: now },
];

const SEED_TASKS: Task[] = [
  { id: "t1", title: "Update RG35XX H product photos", brand_id: "b1", priority: "High", status: "To do", due_date: "2026-04-12", created_at: now, updated_at: now },
  { id: "t2", title: "Create OGKILS Instagram content plan", brand_id: "b2", priority: "Medium", status: "In progress", due_date: "2026-04-15", created_at: now, updated_at: now },
  { id: "t3", title: "Finalize brown sugar syrup pricing", brand_id: "b3", priority: "High", status: "To do", due_date: "2026-04-10", created_at: now, updated_at: now },
  { id: "t4", title: "Reach out to Miyoo for wholesale pricing", brand_id: "b1", priority: "Medium", status: "Done", due_date: null, created_at: now, updated_at: now },
  { id: "t5", title: "Set up Luxium brand guidelines doc", brand_id: "b4", priority: "Low", status: "To do", due_date: "2026-04-20", created_at: now, updated_at: now },
];

export async function seedDatabase(drive: DriveClient, rootFolderId: string) {
  const manifest = await loadManifest(drive, rootFolderId);

  const writes = [
    { table: "brands", data: SEED_BRANDS },
    { table: "products", data: SEED_PRODUCTS },
    { table: "posts", data: SEED_POSTS },
    { table: "suppliers", data: SEED_SUPPLIERS },
    { table: "tasks", data: SEED_TASKS },
    { table: "custom_categories", data: [] as never[] },
  ];

  for (const { table, data } of writes) {
    const fileId = manifest.files[table]?.fileId;
    if (!fileId) throw new Error(`Table ${table} not found in manifest`);

    const tableFile: TableFile<(typeof data)[number]> = {
      version: 1,
      records: data,
    };

    await writeJsonFile(drive, fileId, tableFile);
  }

  return {
    brands: SEED_BRANDS.length,
    products: SEED_PRODUCTS.length,
    posts: SEED_POSTS.length,
    suppliers: SEED_SUPPLIERS.length,
    tasks: SEED_TASKS.length,
  };
}
