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
  { params }: { params: { table: string; id: string } }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const tableName = validateTableName(params.table);
    const { records } = await readTable<BaseRecord>(drive, rootFolderId, tableName);
    const record = records.find((r) => r.id === params.id);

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
  { params }: { params: { table: string; id: string } }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const tableName = validateTableName(params.table);
    const body = await request.json();
    const { record, modifiedTime } = await updateRecord(
      drive, rootFolderId, tableName, params.id, body
    );

    return NextResponse.json({ record, modifiedTime });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { table: string; id: string } }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const tableName = validateTableName(params.table);
    await deleteRecord(drive, rootFolderId, tableName, params.id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
