import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import { listFiles, readJsonFile } from "@/lib/drive/operations";
import { readTable, insertRecord } from "@/lib/db/engine";
import type { CustomCategory, Brand } from "@/types";

interface SchemaFile {
  label: string;
  icon: string;
  brand: string;
  fields: Array<{
    key: string;
    label: string;
    type: string;
    required?: boolean;
    options?: string[];
  }>;
}

export async function POST(request: NextRequest) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { records: existingCategories } = await readTable<CustomCategory>(
      drive,
      rootFolderId,
      "custom_categories"
    );
    const existingSlugs = new Set(existingCategories.map((c) => c.slug));

    const { records: brands } = await readTable<Brand>(
      drive,
      rootFolderId,
      "brands"
    );

    const detected: Array<{
      label: string;
      icon: string;
      brand: string;
      path: string;
    }> = [];

    for (const brand of brands) {
      if (!brand.drive_folder_id) continue;

      const contents = await listFiles(drive, brand.drive_folder_id);
      const subfolders = contents.filter(
        (f) => f.mimeType === "application/vnd.google-apps.folder"
      );

      for (const folder of subfolders) {
        if (folder.name === "Products" || folder.name === "Posts") continue;

        const folderContents = await listFiles(drive, folder.id!);
        const schemaFile = folderContents.find(
          (f) => f.name === "_schema.json"
        );

        if (!schemaFile) continue;

        try {
          const { data: schema } = await readJsonFile<SchemaFile>(
            drive,
            schemaFile.id!
          );
          const slug = schema.label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

          if (existingSlugs.has(slug)) continue;

          await insertRecord(drive, rootFolderId, "custom_categories", {
            label: schema.label,
            slug,
            icon: schema.icon || "📋",
            brand_id: brand.id,
            drive_folder_id: folder.id,
            field_schema: schema.fields,
          });

          detected.push({
            label: schema.label,
            icon: schema.icon || "📋",
            brand: brand.name,
            path: `LuxiumDB/${brand.name}/${folder.name}`,
          });
          existingSlugs.add(slug);
        } catch {
          // Skip malformed schema files
        }
      }
    }

    return NextResponse.json({ detected });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
