"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPinned, Ticket, User } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Track and book", short: "Track", icon: MapPinned, exact: true },
  { href: "/dashboard/tickets", label: "My tickets", short: "Tickets", icon: Ticket },
  { href: "/dashboard/profile", label: "Profile", short: "Profile", icon: User },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

/** Inline links for the header (tablet and up). */
export function PassengerTopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Passenger" className="hidden items-center gap-1 md:flex">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = isActive(pathname, href, exact);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",
              active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Thumb-reach tab bar for phones. */
export function PassengerBottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Passenger" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {items.map(({ href, short, icon: Icon, exact }) => {
          const active = isActive(pathname, href, exact);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" /> {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
