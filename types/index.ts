// ---- Base record type ----
export interface BaseRecord {
  id: string;
  created_at: string;
  updated_at: string;
}

// ---- Table wrapper ----
export interface TableFile<T extends BaseRecord> {
  version: number;
  records: T[];
}

// ---- Brands ----
export interface Brand extends BaseRecord {
  name: string;
  slug: string;
  icon: string;
  color: string;
  color_light: string;
  description: string | null;
  drive_folder_id: string | null;
  drive_created: boolean;
}

// ---- Products ----
export interface Product extends BaseRecord {
  name: string;
  sku: string;
  brand_id: string;
  category: string | null;
  price: number | null;
  stock: number;
  status: "Active" | "Out of stock" | "Pre-order" | "Discontinued";
  platform: string | null;
  media_config: MediaSlotConfig;
}

export interface MediaSlotConfig {
  square: MediaSlot[];
  long: MediaSlot[];
  video: MediaSlot[];
}

export interface MediaSlot {
  slot_key: string;
  slot_label: string;
  slot_hint: string | null;
  is_required: boolean;
  drive_file_id: string | null;
  drive_file_name: string | null;
  drive_thumb_url: string | null;
  sort_order: number;
}

// ---- Posts ----
export interface Post extends BaseRecord {
  brand_id: string;
  platforms: (
    | "TikTok"
    | "Instagram"
    | "Facebook"
    | "Shopee Feed"
    | "YouTube Shorts"
  )[];
  caption: string | null;
  status: "Draft" | "Scheduled" | "Published";
  scheduled_at: string | null;
  reach: string | null;
  media: PostMedia[];
}

export interface PostMedia {
  id: string;
  type: "image" | "video";
  drive_file_id: string;
  drive_file_name: string | null;
  drive_thumb_url: string | null;
  sort_order: number;
}

// ---- Suppliers ----
export interface Supplier extends BaseRecord {
  name: string;
  contact_email: string | null;
  category: string | null;
  country: string | null;
  lead_time: string | null;
  status: "Active" | "Inactive" | "Prospecting";
}

// ---- Tasks ----
export interface Task extends BaseRecord {
  title: string;
  brand_id: string | null;
  priority: "High" | "Medium" | "Low";
  status: "To do" | "In progress" | "Done";
  due_date: string | null;
}

// ---- Custom Categories ----
export interface CustomCategory extends BaseRecord {
  label: string;
  slug: string;
  icon: string;
  brand_id: string;
  drive_folder_id: string | null;
  field_schema: FieldDefinition[];
}

export interface FieldDefinition {
  key: string;
  label: string;
  type:
    | "text"
    | "number"
    | "select"
    | "date"
    | "email"
    | "url"
    | "textarea"
    | "badge";
  required: boolean;
  options?: string[];
}

export interface CustomRecord extends BaseRecord {
  category_id: string;
  data: Record<string, unknown>;
}

// ---- Manifest ----
export interface Manifest {
  rootFolderId: string;
  dataFolderId: string;
  files: Record<string, { fileId: string; modifiedTime: string }>;
  brandFolders: Record<
    string,
    {
      folderId: string;
      subfolders: Record<string, string>;
    }
  >;
}

// ---- Cache types ----
export interface CachedTable<T extends BaseRecord> {
  fileId: string;
  modifiedTime: string;
  data: T[];
  fetchedAt: number;
}

// ---- Table names ----
export const TABLE_NAMES = [
  "brands",
  "products",
  "posts",
  "suppliers",
  "tasks",
  "custom_categories",
  "custom_records",
] as const;

export type TableName = (typeof TABLE_NAMES)[number];

// ---- Default media slot configs ----
export const DEFAULT_SQUARE_SLOTS: MediaSlot[] = [
  { slot_key: "main", slot_label: "Main photo", slot_hint: "Primary product image (1000×1000px)", is_required: true, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 0 },
  { slot_key: "sub_2", slot_label: "Sub photo 2", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 1 },
  { slot_key: "sub_3", slot_label: "Sub photo 3", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 2 },
  { slot_key: "sub_4", slot_label: "Sub photo 4", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 3 },
  { slot_key: "sub_5", slot_label: "Sub photo 5", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 4 },
  { slot_key: "sku_variant", slot_label: "SKU / Variant", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 5 },
  { slot_key: "lifestyle", slot_label: "Lifestyle", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 6 },
];

export const DEFAULT_LONG_SLOTS: MediaSlot[] = [
  { slot_key: "desc_banner", slot_label: "Description banner", slot_hint: "Wide banner image (3:1 ratio)", is_required: true, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 0 },
  { slot_key: "feature_1", slot_label: "Feature highlight 1", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 1 },
  { slot_key: "feature_2", slot_label: "Feature highlight 2", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 2 },
  { slot_key: "feature_3", slot_label: "Feature highlight 3", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 3 },
  { slot_key: "specs", slot_label: "Specs sheet", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 4 },
  { slot_key: "packaging", slot_label: "Packaging shot", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 5 },
  { slot_key: "infographic", slot_label: "Infographic", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 6 },
];

export const DEFAULT_VIDEO_SLOTS: MediaSlot[] = [
  { slot_key: "main_video", slot_label: "Main product video", slot_hint: "Primary video (MP4)", is_required: true, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 0 },
  { slot_key: "unboxing", slot_label: "Unboxing video", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 1 },
  { slot_key: "short_clip", slot_label: "Short-form clip", slot_hint: null, is_required: false, drive_file_id: null, drive_file_name: null, drive_thumb_url: null, sort_order: 2 },
];
