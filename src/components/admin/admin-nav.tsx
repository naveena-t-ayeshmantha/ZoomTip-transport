"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bus, Globe, LayoutDashboard, LogOut, MapPinned, Menu, Route, ScanLine, Settings, Users } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Logo } from "@/components/logo";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; short?: string; icon: typeof Bus; exact?: boolean };

const main: Item[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/live", label: "Live control", short: "Live", icon: MapPinned },
  { href: "/admin/verify", label: "Verify tickets", short: "Verify", icon: ScanLine },
  { href: "/admin/buses", label: "Fleet", icon: Bus },
];
const more: Item[] = [
  { href: "/admin/routes", label: "Routes and stops", icon: Route },
  { href: "/admin/passengers", label: "Passengers", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const isActive = (pathname: string, { href, exact }: Item) => (exact ? pathname === href : pathname.startsWith(href));

function SignOut({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <button type="submit" className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", className)}>
        <LogOut className="size-4" /> Log out
      </button>
    </form>
  );
}

/** Desktop sidebar. */
export function AdminSidebar({ name, username }: { name: string; username: string }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b px-5">
        <Logo href="/admin" />
      </div>
      <p className="px-5 pt-5 pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Conductor</p>
      <nav aria-label="Conductor" className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {[...main, ...more].map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4" /> {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t p-3">
        <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Globe className="size-4" /> Passenger site
        </Link>
        <SignOut />
        <div className="px-3 pt-2">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="truncate text-xs text-muted-foreground">@{username}</p>
        </div>
      </div>
    </aside>
  );
}

/** Phone tab bar: the four jobs a conductor does on the road, plus a menu. */
export function AdminBottomNav({ name, username }: { name: string; username: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const moreActive = more.some((i) => isActive(pathname, i));

  const tab = "flex h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors";
  return (
    <>
      <nav aria-label="Conductor" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {main.map((item) => {
            const active = isActive(pathname, item);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={cn(tab, active ? "text-primary" : "text-muted-foreground")}>
                  <item.icon className="size-5" /> {item.short ?? item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setOpen(true)} className={cn(tab, "w-full", moreActive ? "text-primary" : "text-muted-foreground")}>
              <Menu className="size-5" /> More
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>{name}</SheetTitle>
            <SheetDescription>@{username}</SheetDescription>
          </SheetHeader>
          <nav aria-label="More" className="space-y-1 px-4 pb-6">
            {more.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium",
                  isActive(pathname, item) ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-muted",
                )}
              >
                <item.icon className="size-4" /> {item.label}
              </Link>
            ))}
            <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium hover:bg-muted">
              <Globe className="size-4" /> Passenger site
            </Link>
            <SignOut className="py-3 text-foreground" />
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
