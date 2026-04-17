import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import {
  readTable,
  insertRecord,
  checkTableModified,
  validateTableName,
} from "@/lib/db/engine";
import { loadManifest } from "@/lib/drive/manifest";
import type { BaseRecord } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ table: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { table } = await params;
    const tableName = validateTableName(table);
    const checkOnly = request.nextUrl.searchParams.get("check") === "true";
    const cachedMt = request.headers.get("X-Cached-ModifiedTime");

    if (checkOnly && cachedMt) {
      const modified = await checkTableModified(
        drive, rootFolderId, tableName, cachedMt
      );
      if (!modified) {
        return new NextResponse(null, { status: 304 });
      }
    }

    const manifest = await loadManifest(drive, rootFolderId);
    const fileEntry = manifest.files[tableName];
    const { records, version, modifiedTime } =
      await readTable<BaseRecord>(drive, rootFolderId, tableName);

    return NextResponse.json({
      records, version, modifiedTime, fileId: fileEntry.fileId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ table: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { table } = await params;
    const tableName = validateTableName(table);
    const body = await request.json();
    const manifest = await loadManifest(drive, rootFolderId);
    const fileEntry = manifest.files[tableName];

    const { record, modifiedTime } = await insertRecord(
      drive, rootFolderId, tableName, body
    );

    return NextResponse.json({
      record, modifiedTime, fileId: fileEntry.fileId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
