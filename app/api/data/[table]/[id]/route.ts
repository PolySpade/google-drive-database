import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import {
  readTable,
  updateRecord,
  deleteRecord,
  validateTableName,
} from "@/lib/db/engine";
import type { BaseRecord } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ table: string; id: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { table, id } = await params;
    const tableName = validateTableName(table);
    const { records } = await readTable<BaseRecord>(drive, rootFolderId, tableName);
    const record = records.find((r) => r.id === id);

    if (!record) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ record });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ table: string; id: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { table, id } = await params;
    const tableName = validateTableName(table);
    const body = await request.json();
    const { record, modifiedTime } = await updateRecord(
      drive, rootFolderId, tableName, id, body
    );

    return NextResponse.json({ record, modifiedTime });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ table: string; id: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const { table, id } = await params;
    const tableName = validateTableName(table);
    await deleteRecord(drive, rootFolderId, tableName, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
