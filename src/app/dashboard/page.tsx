import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, Star, Ticket } from "lucide-react";
import { AlertsCard } from "@/components/passenger/alerts-card";
import { FavoritesCard } from "@/components/passenger/favorites-card";
import { LiveBuses } from "@/components/passenger/live-buses";
import { buttonVariants } from "@/components/ui/button";
import { requirePassenger } from "@/lib/auth/session";
import { getLiveBuses } from "@/lib/data/buses";
import { db } from "@/lib/db";
import { formatTravelDate, todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "Track and book" };

export default async function DashboardPage() {
  const user = await requirePassenger();
  const today = todayISO();

  const [buses, nextTrip, upcomingCount, stops, favorites, notifications] = await Promise.all([
    getLiveBuses(),
    // only what a summary needs: the QR token and OTP are deliberately not selected here
    db.booking.findFirst({
      where: { userId: user.id, status: "VALID", travelDate: { gte: today } },
      orderBy: { travelDate: "asc" },
      select: { travelDate: true, seats: true, bus: { select: { plate: true, departure: true, route: { select: { name: true } } } } },
    }),
    db.booking.count({ where: { userId: user.id, status: "VALID", travelDate: { gte: today } } }),
    db.stop.findMany({ orderBy: { name: "asc" } }),
    db.favoriteStop.findMany({ where: { userId: user.id }, include: { stop: true }, orderBy: { createdAt: "asc" } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  const unread = notifications.filter((n) => !n.readAt).length;
  const firstName = user.name.split(" ")[0];

  const stats = [
    { icon: Ticket, label: "Upcoming tickets", value: upcomingCount, href: "/dashboard/tickets" },
    { icon: Star, label: "Saved stops", value: favorites.length, href: "#favorites" },
    { icon: BellRing, label: "New alerts", value: unread, href: "#alerts" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hello, {firstName}</h1>
        <p className="mt-1 text-muted-foreground">Where are you heading today?</p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map(({ icon: Icon, label, value, href }) => (
          <Link key={label} href={href} className="min-w-0 rounded-xl border bg-card p-3 transition-colors hover:border-primary/40 sm:p-4">
            <Icon className="size-4 text-primary" />
            <p className="mt-2 text-xl leading-none font-bold tabular-nums sm:text-2xl">{value}</p>
            <p className="mt-1 text-[11px] leading-tight text-muted-foreground sm:text-xs">{label}</p>
          </Link>
        ))}
      </div>

      {nextTrip && (
        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Your next trip</p>
            <p className="mt-0.5 font-semibold">{nextTrip.bus.route.name}</p>
            <p className="text-sm text-muted-foreground">
              {formatTravelDate(nextTrip.travelDate)} at {nextTrip.bus.departure} - bus {nextTrip.bus.plate} - {nextTrip.seats} seat{nextTrip.seats === 1 ? "" : "s"}
            </p>
          </div>
          <Link href="/dashboard/tickets" className={buttonVariants({ variant: "outline", className: "w-full justify-center sm:w-auto" })}>
            View ticket <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <LiveBuses initial={buses} mode="passenger" favoriteStopIds={favorites.map((f) => f.stop.id)} withSidebar />
        </div>

        <aside className="space-y-6">
          <div id="alerts" className="scroll-mt-24">
            <AlertsCard
              initial={notifications.map((n) => ({ id: n.id, message: n.message, createdAt: n.createdAt.toISOString(), read: n.readAt !== null }))}
            />
          </div>
          <div id="favorites" className="scroll-mt-24">
            <FavoritesCard
              stops={stops.map((s) => ({ id: s.id, name: s.name }))}
              favorites={favorites.map((f) => ({ id: f.stop.id, name: f.stop.name }))}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
