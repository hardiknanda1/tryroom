import "server-only";
import sharp from "sharp";
import type { ImageInput } from "./types";

/**
 * Normalises an uploaded photo for a model: honours EXIF rotation, fits it
 * inside `size` px, and re-encodes as JPEG. Keeps requests small and well
 * inside per-image limits.
 */
export async function toJpeg(image: ImageInput, size = 1024, quality = 85) {
  const buf = await image.read();
  if (!buf.length) throw new Error(`Image ${image.key} is missing from storage`);
  return sharp(buf).rotate().resize(size, size, { fit: "inside", withoutEnlargement: true }).jpeg({ quality }).toBuffer();
}

export async function toBase64Jpeg(image: ImageInput, size = 1024) {
  return (await toJpeg(image, size)).toString("base64");
}

export async function toDataUri(image: ImageInput, size = 1536) {
  return `data:image/jpeg;base64,${await toBase64Jpeg(image, size)}`;
}
