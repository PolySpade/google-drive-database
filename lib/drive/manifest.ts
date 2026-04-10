import { Manifest, TABLE_NAMES } from "@/types";
import type { DriveClient } from "./client";
import {
  createFolder,
  createJsonFile,
  findFileByName,
  readJsonFile,
  writeJsonFile,
} from "./operations";

let cachedManifest: Manifest | null = null;
let manifestFileId: string | null = null;

export async function loadManifest(
  drive: DriveClient,
  rootFolderId: string
): Promise<Manifest> {
  if (cachedManifest) return cachedManifest;

  const fileId = await findFileByName(drive, rootFolderId, "_manifest.json");

  if (!fileId) {
    throw new Error(
      "Manifest not found. Run bootstrap to initialize the Drive structure."
    );
  }

  manifestFileId = fileId;
  const { data } = await readJsonFile<Manifest>(drive, fileId);
  cachedManifest = data;
  return data;
}

export async function updateManifest(
  drive: DriveClient,
  rootFolderId: string,
  patch: Partial<Manifest>
): Promise<Manifest> {
  const current = await loadManifest(drive, rootFolderId);
  const updated: Manifest = {
    ...current,
    ...patch,
    files: { ...current.files, ...patch.files },
    brandFolders: { ...current.brandFolders, ...patch.brandFolders },
  };

  await writeJsonFile(drive, manifestFileId!, updated);
  cachedManifest = updated;
  return updated;
}

export function invalidateManifestCache(): void {
  cachedManifest = null;
  manifestFileId = null;
}

export async function bootstrapDrive(
  drive: DriveClient,
  rootFolderId: string
): Promise<Manifest> {
  // Check if already bootstrapped
  const existing = await findFileByName(drive, rootFolderId, "_manifest.json");
  if (existing) {
    manifestFileId = existing;
    const { data } = await readJsonFile<Manifest>(drive, existing);
    cachedManifest = data;
    return data;
  }

  // Create _data/ folder
  const dataFolderId = await createFolder(drive, "_data", rootFolderId);

  // Create _shared/ folder
  await createFolder(drive, "_shared", rootFolderId);

  // Create empty JSON files for each table
  const files: Manifest["files"] = {};
  for (const tableName of TABLE_NAMES) {
    const { fileId, modifiedTime } = await createJsonFile(
      drive,
      `${tableName}.json`,
      dataFolderId,
      { version: 0, records: [] }
    );
    files[tableName] = { fileId, modifiedTime };
  }

  // Create manifest
  const manifest: Manifest = {
    rootFolderId,
    dataFolderId,
    files,
    brandFolders: {},
  };

  const { fileId: mFileId } = await createJsonFile(
    drive,
    "_manifest.json",
    rootFolderId,
    manifest
  );
  manifestFileId = mFileId;
  cachedManifest = manifest;

  return manifest;
}

export async function createBrandFolders(
  drive: DriveClient,
  rootFolderId: string,
  brandName: string
): Promise<{ folderId: string; subfolders: Record<string, string> }> {
  const manifest = await loadManifest(drive, rootFolderId);
  const rootId = manifest.rootFolderId;

  // Create brand root folder
  const brandFolderId = await createFolder(drive, brandName, rootId);

  // Create subfolders
  const productsFolderId = await createFolder(drive, "Products", brandFolderId);
  const squareFolderId = await createFolder(drive, "Square", productsFolderId);
  const longFolderId = await createFolder(drive, "Long", productsFolderId);
  const videoFolderId = await createFolder(drive, "Video", productsFolderId);
  const postsFolderId = await createFolder(drive, "Posts", brandFolderId);

  const subfolders: Record<string, string> = {
    Products: productsFolderId,
    "Products/Square": squareFolderId,
    "Products/Long": longFolderId,
    "Products/Video": videoFolderId,
    Posts: postsFolderId,
  };

  // Update manifest
  await updateManifest(drive, rootFolderId, {
    brandFolders: {
      ...manifest.brandFolders,
      [brandName]: { folderId: brandFolderId, subfolders },
    },
  });

  return { folderId: brandFolderId, subfolders };
}
