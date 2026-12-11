import bcrypt from "bcryptjs";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

const COST = 12;
// Used to keep response time similar whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync("zoomtip-dummy-password", COST);

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain: string, hash: string | null | undefined) {
  const ok = await bcrypt.compare(plain, hash ?? DUMMY_HASH);
  return hash ? ok : false;
}

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const randomDigits = (len = 6) =>
  Array.from({ length: len }, () => randomInt(0, 10)).join("");
