import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "@/lib/storage/local";

/**
 * Serves files from public/uploads at runtime. Next only serves files that
 * existed in /public at build time when running `next start`, so this keeps
 * the local storage driver working in production-like runs too.
 * Only used by the "local" driver; cloud drivers return absolute URLs.
 */
const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await ctx.params;
  const target = path.resolve(UPLOAD_ROOT, ...segments);
  const type = TYPES[path.extname(target).toLowerCase()];

  if (!type || !target.startsWith(UPLOAD_ROOT + path.sep)) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(target);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
