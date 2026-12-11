import type { Metadata } from "next";
import Link from "next/link";
import { Bus, CheckCheck, MapPinned, ScanLine, Ticket, Users } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminHome() {
  const today = todayISO();
  const [buses, passengers, booked, boarded, seatsToday] = await Promise.all([
    db.bus.findMany({ orderBy: { departure: "asc" }, include: { route: true, currentStop: true } }),
    db.user.count({ where: { role: "PASSENGER" } }),
    db.booking.count({ where: { travelDate: today, status: { in: ["VALID", "USED"] } } }),
    db.booking.count({ where: { travelDate: today, status: "USED" } }),
    db.bookingSeat.groupBy({ by: ["busId"], where: { travelDate: today }, _count: { _all: true } }),
  ]);
  const seatMap = new Map(seatsToday.map((s) => [s.busId, s._count._all]));

  const stats = [
    { label: "Buses", value: buses.length, icon: Bus },
    { label: "Passengers", value: passengers, icon: Users },
    { label: "Tickets today", value: booked, icon: Ticket },
    { label: "Boarded today", value: boarded, icon: CheckCheck },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description="Today at a glance."
        actions={
          <>
            <Link href="/admin/verify" className={buttonVariants({ size: "lg" })}>
              <ScanLine className="size-4" /> Scan tickets
            </Link>
            <Link href="/admin/live" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <MapPinned className="size-4" /> Update location
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border bg-card p-4">
            <Icon className="size-4 text-primary" />
            <p className="mt-3 text-2xl leading-none font-bold tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="fleet-h" className="space-y-3">
        <h2 id="fleet-h" className="text-lg font-semibold">
          Fleet today
        </h2>
        {buses.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
            No buses yet.{" "}
            <Link href="/admin/buses/new" className="font-medium text-primary hover:underline">
              Add the first one
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {buses.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{b.plate}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {b.route.name} - departs {b.departure}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground tabular-nums">
                    {seatMap.get(b.id) ?? 0}/{b.capacity} seats booked
                  </span>
                  <Badge variant={b.currentStop ? "default" : "secondary"}>{b.currentStop?.name ?? "Not started"}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
