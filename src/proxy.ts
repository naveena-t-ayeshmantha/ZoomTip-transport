import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

/**
 * Optimistic route guard: cheap signature check on the session cookie so
 * signed-out visitors never reach protected pages. The pages/actions still
 * call requirePassenger()/requireAdmin(), which re-check the user in the DB.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  const isAdminArea = pathname.startsWith("/admin") && pathname !== "/admin/login";
  const isPassengerArea = pathname.startsWith("/dashboard");

  if (isAdminArea && session?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  if (isPassengerArea && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/api/notifications"],
};
