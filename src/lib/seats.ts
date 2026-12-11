/** Seat layout helpers shared by the seat map (client) and the server actions. */

/** "seats left of the aisle + seats right of it". */
export const SEAT_LAYOUTS = ["2+2", "2+1", "3+2"] as const;
export type SeatLayout = (typeof SEAT_LAYOUTS)[number];
export const DEFAULT_LAYOUT: SeatLayout = "2+2";

export const LAYOUT_LABEL: Record<SeatLayout, string> = {
  "2+2": "2 + 2 (standard)",
  "2+1": "2 + 1 (wider seats)",
  "3+2": "3 + 2 (high capacity)",
};

export function isSeatLayout(v: unknown): v is SeatLayout {
  return typeof v === "string" && (SEAT_LAYOUTS as readonly string[]).includes(v);
}

export type SeatRow = { left: number[]; right: number[] };

/**
 * Seat numbers grouped into rows, front of the bus first. The last row may be
 * short: it fills the left side first, then the right.
 */
export function seatRows(capacity: number, layout: string = DEFAULT_LAYOUT): SeatRow[] {
  const [l, r] = (isSeatLayout(layout) ? layout : DEFAULT_LAYOUT).split("+").map(Number);
  const rows: SeatRow[] = [];
  for (let first = 1; first <= capacity; first += l + r) {
    const nums = Array.from({ length: Math.min(l + r, capacity - first + 1) }, (_, i) => first + i);
    rows.push({ left: nums.slice(0, l), right: nums.slice(l) });
  }
  return rows;
}

/** "3, 4, 12" for display. */
export function formatSeats(seats: number[]): string {
  return [...seats].sort((a, b) => a - b).join(", ");
}
