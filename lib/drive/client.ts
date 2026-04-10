import { google, type drive_v3 } from "googleapis";

/**
 * Create a Google Drive client using the user's OAuth access token.
 * Called per-request — not a singleton.
 */
export function getDriveClient(accessToken: string): drive_v3.Drive {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.drive({ version: "v3", auth });
}

export type DriveClient = drive_v3.Drive;
