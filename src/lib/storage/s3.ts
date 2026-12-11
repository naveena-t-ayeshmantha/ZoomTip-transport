import "server-only";
import type { StorageDriver } from "./types";

/**
 * AWS S3 driver - intentionally a stub so the project has no AWS dependency
 * until you need it. To enable:
 *
 *   npm i @aws-sdk/client-s3
 *   env: S3_BUCKET, S3_REGION, S3_PUBLIC_BASE_URL (CDN / bucket URL),
 *        AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
 *
 *   import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
 *   const s3 = new S3Client({ region: process.env.S3_REGION });
 *
 *   upload:  const key = `${folder}/${randomUUID()}.${ext}`;
 *            await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: buffer, ContentType: contentType }));
 *            return { url: `${process.env.S3_PUBLIC_BASE_URL}/${key}`, key };
 *   delete:  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
 *
 * Then add the bucket host to `images.remotePatterns` in next.config.ts.
 */
export const s3Driver: StorageDriver = {
  name: "s3",
  async upload() {
    throw new Error("S3 storage is not implemented yet - see src/lib/storage/s3.ts");
  },
  async delete() {
    throw new Error("S3 storage is not implemented yet - see src/lib/storage/s3.ts");
  },
};
