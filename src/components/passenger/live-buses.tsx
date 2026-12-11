"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Bus, ChevronDown, Clock, Search, Star, Ticket, Users, X } from "lucide-react";
import { toast } from "sonner";
import { addFavoriteAction, removeFavoriteAction } from "@/actions/passenger";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePolling } from "@/hooks/use-polling";
import type { LiveBus } from "@/lib/data/buses";
import { formatRs } from "@/lib/time";
import { cn } from "@/lib/utils";
import { BookDialog } from "./book-dialog";

type Payload = { buses: LiveBus[] };

/**
 * guest     - not signed in: can track, must log in to book or save stops
 * passenger - can book seats and save favorite stops
 * staff     - conductors/admins: tracking only
 */
export type BoardMode = "guest" | "passenger" | "staff";

export function LiveBuses({
  initial,
  mode,
  favoriteStopIds = [],
  id = "buses",
  withSidebar = false,
}: {
  initial: LiveBus[];
  mode: BoardMode;
  favoriteStopIds?: string[];
  id?: string;
  withSidebar?: boolean;
}) {
  const { data, error } = usePolling<Payload>("/api/buses/live", { buses: initial }, 5000);
  const [booking, setBooking] = useState<LiveBus | null>(null);
  const [query, setQuery] = useState("");
  // optimistic star state: stopId -> wanted value, cleared once the server has answered
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();
  const saved = useMemo(() => new Set(favoriteStopIds), [favoriteStopIds]);
  const isFavorite = (stopId: string) => override[stopId] ?? saved.has(stopId);

  const q = query.trim().toLowerCase();
  const buses = useMemo(
    () =>
      q
        ? data.buses.filter((b) => [b.routeName, b.plate, ...b.stops.map((s) => s.name)].some((t) => t.toLowerCase().includes(q)))
        : data.buses,
    [data.buses, q],
  );

  function toggleFavorite(stopId: string) {
    const want = !isFavorite(stopId);
    setOverride((o) => ({ ...o, [stopId]: want }));
    startTransition(async () => {
      if (want) {
        const fd = new FormData();
        fd.set("stopId", stopId);
        const res = await addFavoriteAction(null, fd);
        if (res?.ok) toast.success(res.message);
        else toast.error(res?.message ?? "Could not save this stop.");
      } else {
        await removeFavoriteAction(stopId);
      }
      setOverride((o) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== stopId)));
    });
  }

  return (
    <section id={id} aria-labelledby={`${id}-h`} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id={`${id}-h`} className="text-xl font-semibold tracking-tight">
            Live buses
          </h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span className={cn("size-2 rounded-full", error ? "bg-brand-red" : "bg-brand-live")} />
            {error ? "Reconnecting..." : "Locations update automatically"}
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search route, stop or bus"
            aria-label="Search routes, stops or buses"
            className="h-10 bg-card pr-9 pl-9"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {buses.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
          {data.buses.length === 0 ? "No buses are registered yet." : `No buses match "${query.trim()}".`}
        </p>
      ) : (
        <div className={cn("grid gap-4 sm:gap-5", withSidebar ? "md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" : "md:grid-cols-2")}>
          {buses.map((bus) => (
            <BusCard key={bus.id} bus={bus} mode={mode} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} onBook={() => setBooking(bus)} />
          ))}
        </div>
      )}

      {/* keep the dialog bound to the freshest copy of the bus */}
      {mode === "passenger" && <BookDialog bus={booking ? (data.buses.find((b) => b.id === booking.id) ?? booking) : null} onClose={() => setBooking(null)} />}
    </section>
  );
}

function BusCard({
  bus,
  mode,
  isFavorite,
  onToggleFavorite,
  onBook,
}: {
  bus: LiveBus;
  mode: BoardMode;
  isFavorite: (stopId: string) => boolean;
  onToggleFavorite: (stopId: string) => void;
  onBook: () => void;
}) {
  const idx = bus.stops.findIndex((s) => s.id === bus.currentStopId);
  const nextDate = bus.bookableDates[0];
  const left = nextDate ? bus.seatsLeft[nextDate] : 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border/90 bg-[radial-gradient(125%_90%_at_100%_0%,color-mix(in_oklch,var(--primary)_9%,var(--card))_0%,var(--card)_55%,color-mix(in_oklch,var(--brand-amber)_6%,var(--card))_100%)] shadow-xs">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[radial-gradient(ellipse_at_top_right,oklch(0.32_0.11_272),oklch(0.16_0.045_272))]">
        {bus.imageUrl ? (
          <>
            <Image src={bus.imageUrl} alt={`Yutong coach ${bus.plate}`} fill sizes="(min-width: 1024px) 45vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0b22]/55 via-transparent to-[#0d0b22]/25" />
          </>
        ) : (
          <Bus className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-white/35" strokeWidth={1.25} />
        )}
        <Badge className="absolute top-3 right-3 border border-white/20 bg-[#12102b]/85 text-white shadow-sm backdrop-blur-xs">{bus.plate}</Badge>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div>
          <h3 className="text-base font-semibold sm:text-lg">{bus.routeName}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" /> Departs {bus.departure}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" /> {left > 0 ? `${left} seats left` : "Fully booked"}
            </span>
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="text-sm">
            <span className="text-muted-foreground">Now at </span>
            <strong>{bus.currentStop ?? "Not started"}</strong>
          </p>
          <ol className="flex items-center" aria-label="Route progress">
            {bus.stops.map((s, i) => (
              <li key={s.id} className="flex flex-1 items-center last:flex-none" title={s.name}>
                <span
                  className={cn(
                    "size-3 shrink-0 rounded-full border-2",
                    i < idx && "border-primary bg-primary",
                    i === idx && "border-primary bg-card ring-3 ring-primary/25",
                    i > idx && "border-border bg-card",
                  )}
                />
                {i < bus.stops.length - 1 && <span className={cn("h-0.5 flex-1 transition-colors", i < idx ? "bg-primary" : "bg-border")} />}
              </li>
            ))}
          </ol>

          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary select-none marker:hidden">
              Route stops
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <ul className="mt-2 divide-y rounded-lg border">
              {bus.stops.map((s, i) => {
                const fav = isFavorite(s.id);
                return (
                  <li key={s.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span
                      aria-hidden
                      className={cn("size-2 shrink-0 rounded-full", i < idx && "bg-primary", i === idx && "bg-primary ring-4 ring-primary/20", i > idx && "bg-border")}
                    />
                    <span className={cn("flex-1", i === idx && "font-semibold")}>{s.name}</span>
                    {i === idx && <Badge variant="secondary">Here now</Badge>}
                    {i < idx && <span className="text-xs text-muted-foreground">Passed</span>}
                    {mode === "passenger" && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(s.id)}
                        aria-pressed={fav}
                        aria-label={fav ? `Remove ${s.name} from favorite stops` : `Save ${s.name} as a favorite stop`}
                        className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <Star className={cn("size-4", fav && "fill-brand-amber text-brand-amber")} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {mode === "guest" && (
              <p className="mt-2 text-xs text-muted-foreground">
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Log in
                </Link>{" "}
                to save favorite stops and get alerts.
              </p>
            )}
          </details>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div>
            <p className="text-xs text-muted-foreground">Fare per seat</p>
            <p className="text-lg leading-tight font-bold tabular-nums">{formatRs(bus.fare)}</p>
          </div>
          {mode === "passenger" && (
            <Button onClick={onBook} disabled={left <= 0 || !nextDate} size="lg" className="shrink-0">
              <Ticket className="size-4" /> Book seats
            </Button>
          )}
          {mode === "guest" && (
            <Link href="/login?next=/dashboard" className={buttonVariants({ size: "lg", className: "shrink-0" })}>
              <Ticket className="size-4" /> Log in to book
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
