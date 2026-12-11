import "server-only";
import { cloudinaryDriver } from "./cloudinary";
import { localDriver } from "./local";
import { s3Driver } from "./s3";
import type { StorageDriver, StoredFile } from "./types";
import { MAX_IMAGE_BYTES, UploadError, sniffImage } from "./validate";

export { UploadError } from "./validate";
export type { StoredFile } from "./types";

function getDriver(): StorageDriver {
  switch (process.env.STORAGE_DRIVER ?? "local") {
    case "cloudinary":
      return cloudinaryDriver;
    case "s3":
      return s3Driver;
    default:
      return localDriver;
  }
}

/**
 * Validate (size + real content type) and store an uploaded image.
 * Returns null when the form field was left empty.
 * Throws UploadError with a user-friendly message when the file is rejected.
 */
export async function saveImage(file: FormDataEntryValue | null, folder: "buses" | "avatars"): Promise<StoredFile | null> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("Image must be 4 MB or smaller.");

  const buffer = Buffer.from(await file.arrayBuffer());
  const kind = sniffImage(buffer);
  if (!kind) throw new UploadError("Only JPG, PNG, WebP or GIF images are allowed.");

  return getDriver().upload({ buffer, ext: kind.ext, contentType: kind.contentType, folder });
}

export async function deleteImage(key: string | null | undefined) {
  if (key) await getDriver().delete(key);
}
