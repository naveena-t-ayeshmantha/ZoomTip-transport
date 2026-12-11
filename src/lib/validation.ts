import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.-]{3,30}$/, "3-30 characters: letters, numbers, dot, dash or underscore");

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(100, "Password is too long");

/** Accepts "077 123 4567", "+94771234567" … and normalises to digits (+ optional leading +). */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{9,15}$/, "Enter a valid phone number"));

/**
 * MongoDB ids are 24 hex characters. Prisma throws on anything else instead of
 * returning "not found", so every id that comes from a form, a cookie or a URL
 * is checked first.
 */
export const OBJECT_ID = /^[a-f\d]{24}$/i;
export const isObjectId = (v: unknown): v is string => typeof v === "string" && OBJECT_ID.test(v);
export const objectIdSchema = z.string().regex(OBJECT_ID, "Invalid id");

export function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

/** Only allow same-site relative redirects after login. */
export function safeNext(next: unknown, fallback: string) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** Prisma P2034: two transactions touched the same data at once; one of them has to give up. */
export function isWriteConflict(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2034";
}

export function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}
