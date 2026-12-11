"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, pick, succeed, type ActionState } from "@/lib/action-state";
import { hashPassword, safeEqualHex, sha256, randomDigits, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { sendSms } from "@/lib/sms";
import { fieldErrors, isUniqueViolation, passwordSchema, phoneSchema, safeNext, usernameSchema } from "@/lib/validation";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

// ── Register ────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: phoneSchema,
  username: usernameSchema,
  password: passwordSchema,
});

export async function registerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const keep = pick(formData, "name", "phone", "username");
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);
  const { name, phone, username, password } = parsed.data;

  const limit = rateLimit(`register:${await clientIp()}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return fail("Too many sign-ups from this network. Try again later.", undefined, keep);

  const existing = await db.user.findFirst({
    where: { OR: [{ username }, { phone }] },
    select: { username: true },
  });
  if (existing) {
    return existing.username === username
      ? fail("That username is taken.", { username: ["Username already exists"] }, keep)
      : fail("That phone number is already registered.", { phone: ["Phone number already registered"] }, keep);
  }

  try {
    const user = await db.user.create({
      data: { name, phone, username, passwordHash: await hashPassword(password), role: "PASSENGER" },
    });
    await createSession(user.id, "PASSENGER");
  } catch (e) {
    if (isUniqueViolation(e)) return fail("That username or phone number is already registered.", undefined, keep);
    throw e;
  }
  redirect("/dashboard");
}

// ── Login (passenger + admin share the logic, role must match) ──────────────
const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

async function login(formData: FormData, role: "PASSENGER" | "ADMIN", fallback: string): Promise<ActionState> {
  const keep = pick(formData, "username");
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);
  const { username, password } = parsed.data;

  const key = `login:${role}:${await clientIp()}:${username}`;
  const limit = rateLimit(key, 6, 15 * 60 * 1000);
  if (!limit.ok) return fail(`Too many attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} min.`, undefined, keep);

  const user = await db.user.findUnique({ where: { username } });
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid || user.role !== role) {
    return fail(role === "ADMIN" ? "Invalid admin credentials." : "Invalid username or password.", undefined, keep);
  }

  resetRateLimit(key);
  await createSession(user.id, role);
  redirect(safeNext(formData.get("next"), fallback));
}

export async function loginAction(_: ActionState, formData: FormData) {
  return login(formData, "PASSENGER", "/dashboard");
}

export async function adminLoginAction(_: ActionState, formData: FormData) {
  return login(formData, "ADMIN", "/admin");
}

export async function logoutAction() {
  const user = await getCurrentUser();
  await destroySession();
  redirect(user?.role === "ADMIN" ? "/admin/login" : "/");
}

// ── Passenger password reset (one-time code by SMS) ─────────────────────────
// Replaces the old "anyone who knows a phone number can set that user's
// password" endpoint with a two-step flow that proves control of the phone.
const CODE_TTL_MS = 10 * 60 * 1000;

export async function requestResetAction(_: ActionState<{ phone: string }>, formData: FormData): Promise<ActionState<{ phone: string }>> {
  const parsed = phoneSchema.safeParse(formData.get("phone"));
  if (!parsed.success) return fail("Enter a valid phone number.", { phone: ["Enter a valid phone number"] });
  const phone = parsed.data;

  const limit = rateLimit(`reset-req:${await clientIp()}:${phone}`, 3, 15 * 60 * 1000);
  if (!limit.ok) return fail("Too many requests. Please wait a few minutes.");

  const user = await db.user.findUnique({ where: { phone } });
  if (user && user.role === "PASSENGER") {
    const code = randomDigits(6);
    await db.passwordReset.deleteMany({ where: { userId: user.id } });
    await db.passwordReset.create({
      data: { userId: user.id, codeHash: sha256(code), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
    });
    await sendSms(phone, `Your ZoomTIP password reset code is ${code}. It expires in 10 minutes.`);
  }
  // Same answer whether or not the number exists, so numbers can't be probed.
  return succeed("If that number is registered, a 6-digit code is on its way.", { phone });
}

const confirmSchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
  newPassword: passwordSchema,
});

export async function confirmResetAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = confirmSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error));
  const { phone, code, newPassword } = parsed.data;

  const genericError = "That code is invalid or has expired. Request a new one.";
  const user = await db.user.findUnique({ where: { phone }, include: { resets: true } });
  const reset = user?.resets[0];
  if (!user || !reset || reset.expiresAt < new Date() || reset.attempts >= 5) return fail(genericError);

  if (!safeEqualHex(sha256(code), reset.codeHash)) {
    await db.passwordReset.update({ where: { id: reset.id }, data: { attempts: { increment: 1 } } });
    return fail(genericError);
  }

  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } }),
    db.passwordReset.deleteMany({ where: { userId: user.id } }),
  ]);
  redirect("/login?reset=1");
}
