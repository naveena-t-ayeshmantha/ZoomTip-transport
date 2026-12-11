export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

export type ImageKind = { ext: "jpg" | "png" | "webp" | "gif"; contentType: string };

/** Detect the real image type from magic bytes. Never trust file.type / file.name. */
export function sniffImage(buf: Buffer): ImageKind | null {
  if (buf.length > 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", contentType: "image/jpeg" };
    if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
      return { ext: "png", contentType: "image/png" };
    if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
      return { ext: "webp", contentType: "image/webp" };
    if (buf.subarray(0, 3).toString("ascii") === "GIF") return { ext: "gif", contentType: "image/gif" };
  }
  return null;
}

export class UploadError extends Error {}
