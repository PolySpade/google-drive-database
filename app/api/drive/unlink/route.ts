import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import { readTable, updateRecord } from "@/lib/db/engine";
import type { Product, Post } from "@/types";

/**
 * POST /api/drive/unlink
 * Body: { fileId: string }
 *
 * Scans products and posts to remove any references to the given Drive file ID.
 * Called after deleting a file from the Drive browser.
 */
export async function POST(request: NextRequest) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { fileId } = await request.json();
    if (!fileId) {
      return NextResponse.json(
        { error: "fileId is required" },
        { status: 400 }
      );
    }

    let unlinked = 0;

    // Scan products — check media_config slots
    const { records: products } = await readTable<Product>(
      drive, rootFolderId, "products"
    );

    for (const product of products) {
      const mc = product.media_config;
      if (!mc) continue;

      let changed = false;

      for (const category of ["square", "long", "video"] as const) {
        const slots = mc[category];
        if (!slots) continue;

        for (const slot of slots) {
          if (slot.drive_file_id === fileId) {
            slot.drive_file_id = null;
            slot.drive_file_name = null;
            slot.drive_thumb_url = null;
            changed = true;
            unlinked++;
          }
        }
      }

      if (changed) {
        await updateRecord(drive, rootFolderId, "products", product.id, {
          media_config: mc,
        });
      }
    }

    // Scan posts — check media array
    const { records: posts } = await readTable<Post>(
      drive, rootFolderId, "posts"
    );

    for (const post of posts) {
      if (!post.media) continue;

      const before = post.media.length;
      const filtered = post.media.filter((m) => m.drive_file_id !== fileId);

      if (filtered.length < before) {
        await updateRecord(drive, rootFolderId, "posts", post.id, {
          media: filtered,
        });
        unlinked += before - filtered.length;
      }
    }

    return NextResponse.json({ unlinked });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
