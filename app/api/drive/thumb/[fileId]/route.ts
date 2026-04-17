import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, isErrorResponse } from "@/lib/api-helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const ctx = await getRequestContext(request);
  if (isErrorResponse(ctx)) return ctx;
  const { drive } = ctx;

  try {
    const { fileId } = await params;

    // Download the file content directly via Drive API
    const [content, meta] = await Promise.all([
      drive.files.get(
        { fileId, alt: "media" },
        { responseType: "arraybuffer" }
      ),
      drive.files.get({ fileId, fields: "mimeType" }),
    ]);

    const mimeType = meta.data.mimeType || "image/jpeg";

    return new NextResponse(Buffer.from(content.data as ArrayBuffer), {
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
