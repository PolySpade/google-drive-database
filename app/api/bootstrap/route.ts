import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import { bootstrapDrive } from "@/lib/drive/manifest";

export async function POST(request: NextRequest) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive, rootFolderId } = ctx;

  try {
    const manifest = await bootstrapDrive(drive, rootFolderId);
    return NextResponse.json({ success: true, manifest });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
