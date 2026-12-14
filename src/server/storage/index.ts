import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { newId } from "@/lib/id";

/**
 * Storage driver. Ships with local disk; swap `driver` for S3/R2/GCS by
 * implementing the same three methods.
 */
export interface StorageDriver {
  put(key: string, data: Buffer, mimeType: string): Promise<void>;
  get(key: string): Promise<{ data: Buffer; mimeType: string } | null>;
  delete(key: string): Promise<void>;
}

const ROOT = path.resolve(process.env.STORAGE_DIR ?? "./storage");
const MIME_BY_EXT: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };
const EXT_BY_MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

const safe = (key: string) => {
  const p = path.resolve(ROOT, key);
  if (!p.startsWith(ROOT + path.sep)) throw new Error("Invalid storage key");
  return p;
};

const localDriver: StorageDriver = {
  async put(key, data) {
    const p = safe(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, data);
  },
  async get(key) {
    try {
      const data = await fs.readFile(safe(key));
      const ext = key.split(".").pop()?.toLowerCase() ?? "";
      return { data, mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  },
  async delete(key) {
    await fs.rm(safe(key), { force: true });
  },
};

export const storage: StorageDriver = localDriver;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export class UploadError extends Error {}

/** Validates an uploaded image and stores it under `<userId>/<folder>/`. Returns its key. */
export async function saveImage(file: File, userId: string, folder: string) {
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Choose an image to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be under 10 MB.");
  const ext = EXT_BY_MIME[file.type];
  if (!ext) throw new UploadError("Use a JPG, PNG, WebP or AVIF image.");
  const key = `${userId}/${folder}/${newId()}.${ext}`;
  await storage.put(key, Buffer.from(await file.arrayBuffer()), file.type);
  return key;
}

export function imageInput(key: string) {
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return {
    key,
    mimeType: MIME_BY_EXT[ext] ?? "application/octet-stream",
    read: async () => (await storage.get(key))?.data ?? Buffer.alloc(0),
  };
}

export const fileUrl = (key: string) => `/api/files/${key}`;
