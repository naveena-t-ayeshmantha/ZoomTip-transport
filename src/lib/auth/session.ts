import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { Role } from "@/lib/constants";
import { isObjectId } from "@/lib/validation";
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, signSession, verifySession } from "./token";

export async function createSession(userId: string, role: Role) {
  const token = await signSession({ sub: userId, role });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user (fresh from the DB), or null. Memoised per request. */
export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session || !isObjectId(session.sub)) return null;
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, username: true, phone: true, role: true, avatarUrl: true, avatarKey: true },
  });
  // The role in the DB is the source of truth, not the one in the token.
  if (!user || user.role !== session.role) return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requirePassenger(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "PASSENGER") redirect("/admin");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");
  return user;
}
