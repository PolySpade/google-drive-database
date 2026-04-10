import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getDriveClient } from "@/lib/drive/client";
import { listRootFolders, createRootFolder, findFileByName } from "@/lib/drive/operations";
import { bootstrapDrive } from "@/lib/drive/manifest";

/**
 * GET /api/setup — List folders in the user's Drive root for folder selection.
 * Also checks each folder for an existing _manifest.json (= already a LuxiumDB folder).
 */
export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const drive = getDriveClient(session.accessToken);
    const folders = await listRootFolders(drive);

    // Check which folders already have a _manifest.json (existing LuxiumDB setups)
    const foldersWithStatus = await Promise.all(
      folders.map(async (f) => {
        const manifestId = await findFileByName(drive, f.id!, "_manifest.json");
        return {
          id: f.id!,
          name: f.name!,
          hasManifest: !!manifestId,
        };
      })
    );

    return NextResponse.json({ folders: foldersWithStatus });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * POST /api/setup — Create a new folder or select an existing one, then bootstrap it.
 * Body: { action: "create", name: "LuxiumDB" } or { action: "select", folderId: "..." }
 * Sets the luxiumdb-root cookie.
 */
export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const drive = getDriveClient(session.accessToken);
    const body = await request.json();
    let rootFolderId: string;

    if (body.action === "create") {
      const name = body.name || "LuxiumDB";
      rootFolderId = await createRootFolder(drive, name);
    } else if (body.action === "select" && body.folderId) {
      rootFolderId = body.folderId;
    } else {
      return NextResponse.json(
        { error: "Invalid action. Use 'create' or 'select'." },
        { status: 400 }
      );
    }

    // Bootstrap the folder (creates _data/, JSON files, _manifest.json if not exists)
    const manifest = await bootstrapDrive(drive, rootFolderId);

    // Set cookie so subsequent requests include the root folder ID
    const response = NextResponse.json({
      success: true,
      rootFolderId,
      manifest,
    });
    response.cookies.set("luxiumdb-root", rootFolderId, {
      httpOnly: false, // Needs to be readable by client JS for the header
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365, // 1 year
    });

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
