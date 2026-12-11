import "server-only";
import { db } from "@/lib/db";
import { BOOKING_WINDOW_DAYS } from "@/lib/constants";
import { addDaysISO, nowHHmm, todayISO } from "@/lib/time";

export type LiveBus = {
  id: string;
  plate: string;
  routeName: string;
  departure: string;
  fare: number;
  capacity: number;
  /** Seat arrangement, e.g. "2+2". */
  layout: string;
  imageUrl: string | null;
  currentStopId: string | null;
  currentStop: string | null;
  /** Ordered stops of the route (for the progress bar and the admin "move to" list). */
  stops: { id: string; name: string }[];
  /** Dates (YYYY-MM-DD) a passenger can still book, soonest first. */
  bookableDates: string[];
  /** Free seats per bookable date. */
  seatsLeft: Record<string, number>;
  /** Seat numbers already reserved, per bookable date. Drives the seat map. */
  takenSeats: Record<string, number[]>;
};

/** Dates a bus can be booked for: today (only if it has not left yet) up to the booking window. */
export function bookableDatesFor(departure: string, now = new Date()): string[] {
  const today = todayISO(now);
  const start = departure > nowHHmm(now) ? 0 : 1;
  return Array.from({ length: BOOKING_WINDOW_DAYS - start }, (_, i) => addDaysISO(today, start + i));
}

export async function getLiveBuses(): Promise<LiveBus[]> {
  const buses = await db.bus.findMany({
    orderBy: [{ departure: "asc" }, { plate: "asc" }],
    include: {
      route: { include: { stops: { orderBy: { sequence: "asc" }, include: { stop: true } } } },
      currentStop: true,
    },
  });

  const now = new Date();
  const today = todayISO(now);
  const lastDate = addDaysISO(today, BOOKING_WINDOW_DAYS);

  const reserved = await db.bookingSeat.findMany({
    where: { travelDate: { gte: today, lte: lastDate } },
    select: { busId: true, travelDate: true, seatNumber: true },
  });
  const takenMap = new Map<string, number[]>();
  for (const r of reserved) {
    const key = `${r.busId}|${r.travelDate}`;
    takenMap.set(key, [...(takenMap.get(key) ?? []), r.seatNumber]);
  }

  return buses.map((b) => {
    const bookableDates = bookableDatesFor(b.departure, now);
    return {
      id: b.id,
      plate: b.plate,
      routeName: b.route.name,
      departure: b.departure,
      fare: b.fare,
      capacity: b.capacity,
      layout: b.layout,
      imageUrl: b.imageUrl,
      currentStopId: b.currentStopId,
      currentStop: b.currentStop?.name ?? null,
      stops: b.route.stops.map((rs) => ({ id: rs.stop.id, name: rs.stop.name })),
      bookableDates,
      seatsLeft: Object.fromEntries(
        bookableDates.map((d) => [d, Math.max(0, b.capacity - (takenMap.get(`${b.id}|${d}`)?.length ?? 0))]),
      ),
      takenSeats: Object.fromEntries(bookableDates.map((d) => [d, takenMap.get(`${b.id}|${d}`) ?? []])),
    };
  });
}
