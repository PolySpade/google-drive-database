import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";
import { createFolder, listFiles } from "@/lib/drive/operations";

export async function GET(request: NextRequest) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive } = ctx;

  try {
    const folderId = request.nextUrl.searchParams.get("folderId");
    if (!folderId) {
      return NextResponse.json(
        { error: "folderId is required" },
        { status: 400 }
      );
    }

    const files = await listFiles(drive, folderId);
    const folders = files.filter(
      (f) => f.mimeType === "application/vnd.google-apps.folder"
    );

    return NextResponse.json({ folders });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive } = ctx;

  try {
    const { name, parentId } = await request.json();
    if (!name || !parentId) {
      return NextResponse.json(
        { error: "name and parentId are required" },
        { status: 400 }
      );
    }

    const folderId = await createFolder(drive, name, parentId);
    return NextResponse.json({ folderId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
