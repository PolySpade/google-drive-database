# Phase 3 Design: Schema Builder + Dynamic Tables + Drive Browser

## Context

Luxium DB Phases 1-2 are complete: scaffold, auth, brands CRUD, products (with media manager), social posts, suppliers, and tasks — all backed by Google Drive JSON files with IndexedDB caching.

Phase 3 adds the remaining features: user-defined custom categories via a schema builder, dynamic table rendering for those categories, and a Drive folder browser with schema auto-detection.

Build order: Schema Builder → Dynamic Tables → Drive Browser (natural dependency chain).

---

## 1. Schema Builder

### What it does
A modal that lets users define new record types (e.g. "Events", "Inventory") by specifying a list of typed fields. On save, it creates the category in the database and sets up the corresponding Drive folder with `_schema.json`.

### Trigger
The `+` button in the Sidebar's Records section header opens this modal.

### Components
- `components/schema/SchemaBuilder.tsx` — the full modal
- `components/schema/FieldRow.tsx` — a single editable field row

### SchemaBuilder modal fields
- **Category name** — text input (required)
- **Brand** — dropdown populated from brands registry
- **Icon** — emoji picker (same 18 options as BrandModal)
- **Field list** — ordered array of FieldRow components
- **+ Add field** button at bottom
- **Live JSON preview** — monospace code block showing the `_schema.json` that will be written

### FieldRow component
Each row contains:
- Up/down arrow buttons for reordering
- Label text input
- Type pill — clickable button, cycles through: text → number → select → date → email → url → textarea → badge
- Required/optional toggle
- Delete button (disabled for the first field — every category needs at least one field)
- Conditional second row: when type is `select` or `badge`, show a text input for comma-separated options

### On save (new category)
1. POST to `/api/data/custom_categories` with `{ label, slug, icon, brand_id, field_schema, drive_folder_id: null }`
2. POST to `/api/drive/folders` to create `LuxiumDB/{BrandName}/{CategoryName}/` folder
3. Write `_schema.json` to that folder (via a new `/api/drive/schema` endpoint)
4. Write empty `records.json` to that folder
5. Update the category record with the `drive_folder_id`
6. Sidebar re-renders automatically (reads from `useTable('custom_categories')`)

### Schema editing
- Existing custom categories show an "Edit schema" button in their table view header
- Opens SchemaBuilder pre-populated with current fields
- Save does a PUT update instead of POST create

---

## 2. Dynamic Custom Category Tables

### What it does
A dynamic route that renders any custom category as a filtered, searchable table based on its `field_schema`.

### Route
`app/(dashboard)/[catId]/page.tsx` — `catId` is the category slug.

### Data storage
- Category metadata → `custom_categories.json` (existing table)
- Records → `custom_records.json` (new table, added to `TABLE_NAMES`)
- Each record: `{ id, category_id, data: { field_key: value, ... }, created_at, updated_at }`

### Table rendering rules
- Show first 6 non-textarea fields as columns
- `badge` and `select` values → `<Badge>` component
- `date` fields → monospace muted text
- `number` fields → monospace
- First field → bold text (name/title field)
- Actions column: edit ✎ + delete ✕

### Add/edit modal
- Reuses the existing `RecordModal` component
- Field definitions derived from `field_schema`: map each schema field to a `FieldDef` for RecordModal
- Modal dynamically renders correct input per type

### Filter bar
- Auto-generated from fields where `type` is `select` or `badge`
- Uses existing `useFilters` + `FilterBar` components

### Sidebar integration
- Custom categories appear inline in the Records nav section after the 5 built-in items
- Each shows: `{icon} {label}` with record count badge
- Links to `/{slug}`
- Active state uses same styling as other nav items

---

## 3. Drive Browser

### What it does
A page that shows the full LuxiumDB/ folder tree from Google Drive, grouped by brand and subfolder.

### Route
`app/(dashboard)/drive/page.tsx` (replaces current stub).

### Layout
For each known folder (from manifest `brandFolders`):
- **Breadcrumb path** — e.g. `GameCove / Products / Square`
- **File count**
- **File list** — each file shows:
  - Type icon: 🖼 for images, 🎬 for videos, 📄 for JSON/other
  - Filename
  - Copy link ⎘ button (copies `webViewLink` to clipboard, shows toast)

### Data fetching
- Read manifest to get all folder IDs
- For each folder, call `/api/drive/files?folderId=X`
- Load progressively — render folders as they resolve, don't wait for all

### Sync button
- Button in the Topbar: "Sync Drive"
- Calls `POST /api/drive/sync`
- The sync endpoint:
  1. Lists all brand folders from manifest
  2. For each brand folder, lists subfolders
  3. In each subfolder, checks for `_schema.json`
  4. If found and no matching `custom_categories` record exists, parses the schema and auto-creates the category
  5. Returns a list of newly detected categories

### Auto-detection banner
- For each newly detected category, show a dismissible banner:
  `[Auto-detected] Found {icon} {label} schema in LuxiumDB/{Brand}/{Category} — added to sidebar.`
- Banners appear at the top of the Drive page
- Dismissible via ✕ button

### New API endpoint
`POST /api/drive/sync` — scans Drive for `_schema.json` files, auto-creates categories. Returns `{ detected: [{ label, icon, brand, path }] }`.

---

## Files to Create/Modify

### New files
| File | Purpose |
|------|---------|
| `components/schema/SchemaBuilder.tsx` | Schema builder modal |
| `components/schema/FieldRow.tsx` | Individual field editor row |
| `app/(dashboard)/[catId]/page.tsx` | Dynamic custom category table |
| `app/api/drive/sync/route.ts` | Drive sync + schema auto-detection |

### Modified files
| File | Change |
|------|--------|
| `types/index.ts` | Add `"custom_records"` to `TABLE_NAMES` |
| `components/layout/Sidebar.tsx` | Render custom categories inline, wire `+` button to SchemaBuilder |
| `app/(dashboard)/drive/page.tsx` | Replace stub with full Drive browser |
| `lib/drive/manifest.ts` | Add `bootstrapDrive` to also create `custom_records.json` |

---

## Verification

1. **Schema builder**: Open via `+` button → define 3 fields (text, select, date) → save → verify category appears in sidebar + Drive folder created with `_schema.json`
2. **Dynamic table**: Click the new category in sidebar → add 3 records → verify table renders with correct column types → filter by select field → edit a record → delete a record
3. **Drive browser**: Navigate to `/drive` → verify folder tree loads with files → click copy link → verify clipboard + toast → click Sync → verify `_schema.json` detection works
4. **Schema editing**: Edit an existing custom category → add a field → save → verify table updates with new column
