import { NextRequest, NextResponse } from "next/server";
import { getServerSession, isAuthError, type SessionWithToken } from "./auth";
import { getDriveClient, type DriveClient } from "./drive/client";

export interface RequestContext {
  session: SessionWithToken;
  drive: DriveClient;
  rootFolderId: string;
}

/**
 * Extract auth session, Drive client, and root folder ID from a request.
 * Returns NextResponse on failure (401 or 400), or RequestContext on success.
 */
export async function getRequestContext(
  request: NextRequest
): Promise<RequestContext | NextResponse> {
  const session = await getServerSession();
  if (!session || isAuthError(session as never)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rootFolderId =
    request.headers.get("X-Root-Folder-Id") ||
    request.cookies.get("luxiumdb-root")?.value;

  if (!rootFolderId) {
    return NextResponse.json(
      { error: "Root folder not configured. Complete setup first." },
      { status: 400 }
    );
  }

  const drive = getDriveClient(session.accessToken);
  return { session, drive, rootFolderId };
}

export function isErrorResponse(
  ctx: RequestContext | NextResponse
): ctx is NextResponse {
  return ctx instanceof NextResponse;
}
