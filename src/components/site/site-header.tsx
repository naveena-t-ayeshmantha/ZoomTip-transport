import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { MobileNav } from "./mobile-nav";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const home = user ? (user.role === "ADMIN" ? "/admin" : "/dashboard") : null;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {home ? (
            <Link href={home} className={buttonVariants({ size: "lg" })}>
              <LayoutDashboard className="size-4" /> {user?.role === "ADMIN" ? "Conductor dashboard" : "My dashboard"}
            </Link>
          ) : (
            <>
              <Link href="/admin/login" className={buttonVariants({ variant: "ghost", size: "lg" })}>
                Conductor
              </Link>
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Log in
              </Link>
              <Link href="/register" className={buttonVariants({ size: "lg" })}>
                Sign up
              </Link>
            </>
          )}
        </nav>

        <div className="md:hidden">
          <MobileNav signedInHref={home} />
        </div>
      </div>
    </header>
  );
}
