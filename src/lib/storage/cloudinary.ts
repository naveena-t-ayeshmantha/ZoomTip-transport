import "server-only";
import { createHash } from "node:crypto";
import type { StorageDriver } from "./types";

/**
 * Cloudinary driver using the signed REST upload API (no SDK needed).
 * Set STORAGE_DRIVER=cloudinary and CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET.
 * NOTE: written to Cloudinary's documented signing scheme but not exercised
 * against a live account in this repo - test it with your credentials.
 */
function creds() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new Error("Cloudinary env vars are not set.");
  return { cloud, key, secret };
}

const sign = (params: Record<string, string>, secret: string) =>
  createHash("sha1")
    .update(
      Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join("&") + secret,
    )
    .digest("hex");

export const cloudinaryDriver: StorageDriver = {
  name: "cloudinary",

  async upload({ buffer, contentType, folder }) {
    const { cloud, key, secret } = creds();
    const timestamp = String(Math.floor(Date.now() / 1000));
    const params = { folder: `zoomtip/${folder}`, timestamp };

    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(buffer)], { type: contentType }));
    form.set("api_key", key);
    form.set("timestamp", timestamp);
    form.set("folder", params.folder);
    form.set("signature", sign(params, secret));

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`Cloudinary upload failed (${res.status}).`);
    const json = (await res.json()) as { secure_url: string; public_id: string };
    return { url: json.secure_url, key: json.public_id };
  },

  async delete(publicId) {
    const { cloud, key, secret } = creds();
    const timestamp = String(Math.floor(Date.now() / 1000));
    const form = new FormData();
    form.set("public_id", publicId);
    form.set("api_key", key);
    form.set("timestamp", timestamp);
    form.set("signature", sign({ public_id: publicId, timestamp }, secret));
    await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/destroy`, { method: "POST", body: form }).catch(() => {});
  },
};
