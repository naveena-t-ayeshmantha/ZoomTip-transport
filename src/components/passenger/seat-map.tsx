"use client";

import { cn } from "@/lib/utils";
import { seatRows } from "@/lib/seats";

type Props = {
  capacity: number;
  layout?: string;
  /** Seats someone has already booked. */
  taken?: number[];
  selected?: number[];
  /** How many seats one booking may hold. */
  max?: number;
  onToggle?: (seat: number) => void;
  /** Read-only picture of the layout (used when an admin edits a bus). */
  preview?: boolean;
  className?: string;
};

/**
 * Top-down bus layout: front of the bus at the top, an aisle in between.
 * Every seat is a real button, so it works with touch, mouse and keyboard, and
 * screen readers hear "Seat 7, available".
 */
export function SeatMap({ capacity, layout, taken = [], selected = [], max = 6, onToggle, preview = false, className }: Props) {
  const takenSet = new Set(taken);
  const full = selected.length >= max;

  function seatButton(seat: number) {
    const isTaken = takenSet.has(seat);
    const isSelected = selected.includes(seat);
    const blocked = preview || isTaken || (!isSelected && full);
    return (
      <button
        key={seat}
        type="button"
        onClick={() => onToggle?.(seat)}
        disabled={blocked}
        aria-pressed={preview ? undefined : isSelected}
        aria-label={preview ? `Seat ${seat}` : `Seat ${seat}, ${isTaken ? "taken" : isSelected ? "selected" : "available"}`}
        className={cn(
          "size-9 shrink-0 rounded-lg border text-xs font-medium tabular-nums transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-10 sm:text-sm",
          preview && "cursor-default bg-card text-muted-foreground",
          !preview && isTaken && "cursor-not-allowed border-transparent bg-muted text-muted-foreground/60 line-through",
          !preview && isSelected && "border-primary bg-primary text-primary-foreground",
          !preview && !isTaken && !isSelected && "bg-card hover:border-primary hover:bg-accent",
          !preview && !isTaken && !isSelected && full && "cursor-not-allowed opacity-50 hover:border-border hover:bg-card",
        )}
      >
        {seat}
      </button>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="overflow-x-auto">
        <div className="mx-auto w-fit min-w-0 space-y-2 rounded-2xl border bg-muted/50 p-2.5 sm:p-3">
          <div className="rounded-lg border border-dashed bg-card py-1 text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Front
          </div>
          <div className="max-h-72 space-y-1.5 overflow-y-auto overscroll-contain pr-1" role="group" aria-label="Seats">
            {seatRows(capacity, layout).map((row) => (
              <div key={(row.left[0] ?? row.right[0]) as number} className="flex items-center gap-1 sm:gap-1.5">
                <div className="flex gap-1 sm:gap-1.5">{row.left.map(seatButton)}</div>
                <div aria-hidden className="w-3 shrink-0 sm:w-5" />
                <div className="flex gap-1 sm:gap-1.5">{row.right.map(seatButton)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {!preview && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Legend">
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded border bg-card" /> Available
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded border border-primary bg-primary" /> Selected
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3.5 rounded bg-muted" /> Taken
          </li>
        </ul>
      )}
    </div>
  );
}
