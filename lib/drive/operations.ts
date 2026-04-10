import type { DriveClient } from "./client";
import { Readable } from "stream";

export async function createFolder(
  drive: DriveClient,
  name: string,
  parentId: string
): Promise<string> {
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id",
  });
  return res.data.id!;
}

export async function listFiles(drive: DriveClient, folderId: string) {
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields:
      "files(id, name, mimeType, thumbnailLink, webViewLink, modifiedTime)",
    orderBy: "name",
    pageSize: 1000,
  });
  return res.data.files || [];
}

export async function readJsonFile<T>(
  drive: DriveClient,
  fileId: string
): Promise<{ data: T; modifiedTime: string }> {
  const [content, meta] = await Promise.all([
    drive.files.get({ fileId, alt: "media" }),
    drive.files.get({ fileId, fields: "modifiedTime" }),
  ]);
  return {
    data: content.data as T,
    modifiedTime: meta.data.modifiedTime!,
  };
}

export async function writeJsonFile(
  drive: DriveClient,
  fileId: string,
  data: unknown
): Promise<string> {
  const res = await drive.files.update({
    fileId,
    media: {
      mimeType: "application/json",
      body: JSON.stringify(data, null, 2),
    },
    fields: "modifiedTime",
  });
  return res.data.modifiedTime!;
}

export async function createJsonFile(
  drive: DriveClient,
  name: string,
  parentId: string,
  data: unknown
): Promise<{ fileId: string; modifiedTime: string }> {
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/json",
      parents: [parentId],
    },
    media: {
      mimeType: "application/json",
      body: JSON.stringify(data, null, 2),
    },
    fields: "id, modifiedTime",
  });
  return {
    fileId: res.data.id!,
    modifiedTime: res.data.modifiedTime!,
  };
}

export async function uploadFile(
  drive: DriveClient,
  folderId: string,
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<{ fileId: string; thumbnailUrl: string | null }> {
  const stream = new Readable();
  stream.push(fileBuffer);
  stream.push(null);

  const res = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
    },
    media: {
      mimeType,
      body: stream,
    },
    fields: "id, thumbnailLink",
  });
  return {
    fileId: res.data.id!,
    thumbnailUrl: res.data.thumbnailLink || null,
  };
}

export async function deleteFile(
  drive: DriveClient,
  fileId: string
): Promise<void> {
  await drive.files.delete({ fileId });
}

export async function getFileMetadata(
  drive: DriveClient,
  fileId: string
): Promise<{ modifiedTime: string }> {
  const res = await drive.files.get({
    fileId,
    fields: "modifiedTime",
  });
  return { modifiedTime: res.data.modifiedTime! };
}

export async function findFileByName(
  drive: DriveClient,
  parentId: string,
  name: string
): Promise<string | null> {
  const res = await drive.files.list({
    q: `'${parentId}' in parents and name = '${name}' and trashed = false`,
    fields: "files(id)",
    pageSize: 1,
  });
  return res.data.files?.[0]?.id || null;
}

/**
 * List folders in the user's Drive root (My Drive).
 * Used by the onboarding folder picker.
 */
export async function listRootFolders(drive: DriveClient) {
  const res = await drive.files.list({
    q: "'root' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
    fields: "files(id, name)",
    orderBy: "name",
    pageSize: 100,
  });
  return res.data.files || [];
}

/**
 * Create a folder in the user's Drive root.
 */
export async function createRootFolder(
  drive: DriveClient,
  name: string
): Promise<string> {
  const res = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: ["root"],
    },
    fields: "id",
  });
  return res.data.id!;
}
