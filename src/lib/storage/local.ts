import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageDriver } from "./types";

export const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

/** Development driver: writes into public/uploads and serves from /uploads/... */
export const localDriver: StorageDriver = {
  name: "local",

  async upload({ buffer, ext, folder }) {
    const safeFolder = folder.replace(/[^a-z0-9_-]/gi, "");
    const filename = `${randomUUID()}.${ext}`;
    const dir = path.join(UPLOAD_ROOT, safeFolder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), buffer);
    const key = `${safeFolder}/${filename}`;
    return { url: `/uploads/${key}`, key };
  },

  async delete(key) {
    const target = path.resolve(UPLOAD_ROOT, key);
    // path-traversal guard
    if (!target.startsWith(UPLOAD_ROOT + path.sep)) return;
    await unlink(target).catch(() => {});
  },
};
